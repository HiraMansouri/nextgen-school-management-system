"""
NextGen School Management Platform - Scheduling & Collision Detection Engine
High-performance algorithmic service handling collision detection, daily dynamic schedule
resolution with eager-loading N+1 prevention, and automated change notification dispatching.
"""

from datetime import date, datetime, time
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.academic import (
    AcademicYear,
    Classroom,
    ClassroomEnrollment,
    EnrollmentStatus,
    Subject,
    TeacherAssignment,
)
from app.models.schedule import (
    ChangeType,
    DailyScheduleOverride,
    DayOfWeek,
    ScheduleNotification,
    ScheduleSlot,
)
from app.models.user import (
    ParentProfile,
    ParentStudentRelation,
    StudentProfile,
    TeacherProfile,
    User,
)
from app.schemas.schedule import DailyTimelineItem


# ------------------------------------------------------------------------------
# Date to Iranian Educational DayOfWeek Conversion
# ------------------------------------------------------------------------------
def get_day_of_week_from_date(target_date: date) -> DayOfWeek:
    """
    Maps standard Python weekday (0=Monday ... 6=Sunday) to the educational
    Iranian DayOfWeek enum (Saturday to Friday).
    """
    weekday_idx = target_date.weekday()
    mapping = {
        5: DayOfWeek.SATURDAY,   # شنبه
        6: DayOfWeek.SUNDAY,     # یکشنبه
        0: DayOfWeek.MONDAY,     # دوشنبه
        1: DayOfWeek.TUESDAY,    # سه‌شنبه
        2: DayOfWeek.WEDNESDAY,  # چهارشنبه
        3: DayOfWeek.THURSDAY,   # پنج‌شنبه
        4: DayOfWeek.FRIDAY,     # جمعه
    }
    return mapping[weekday_idx]


# ------------------------------------------------------------------------------
# 1. Algorithmic Overlap & Collision Guard Engine
# ------------------------------------------------------------------------------
async def check_schedule_collision(
    db: AsyncSession,
    academic_year_id: uuid.UUID,
    classroom_id: uuid.UUID,
    teacher_id: uuid.UUID,
    day_of_week: DayOfWeek,
    start_time: time,
    end_time: time,
    exclude_slot_id: Optional[uuid.UUID] = None,
) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Algorithmic collision detection ensuring:
    1. Classroom is NOT double-booked at the same time interval.
    2. Teacher is NOT double-booked across ANY classroom at the same time interval.
    Time overlap condition: (slot.start_time < new_end_time) AND (slot.end_time > new_start_time)
    """

    # --------------------------------------------------------------------------
    # Check 1: Classroom Double-Booking
    # --------------------------------------------------------------------------
    room_query = (
        select(ScheduleSlot)
        .options(
            selectinload(ScheduleSlot.teacher_assignment).selectinload(TeacherAssignment.subject),
            selectinload(ScheduleSlot.classroom),
        )
        .where(
            ScheduleSlot.academic_year_id == academic_year_id,
            ScheduleSlot.classroom_id == classroom_id,
            ScheduleSlot.day_of_week == day_of_week,
            ScheduleSlot.is_deleted.is_(False),
            ScheduleSlot.is_active.is_(True),
            ScheduleSlot.start_time < end_time,
            ScheduleSlot.end_time > start_time,
        )
    )
    if exclude_slot_id:
        room_query = room_query.where(ScheduleSlot.id != exclude_slot_id)

    room_conflict_res = await db.execute(room_query)
    room_conflict = room_conflict_res.scalar_one_or_none()

    if room_conflict:
        subj_name = (
            room_conflict.teacher_assignment.subject.title
            if room_conflict.teacher_assignment and room_conflict.teacher_assignment.subject
            else "Another Subject"
        )
        room_name = room_conflict.classroom.name if room_conflict.classroom else "Target Classroom"
        details = (
            f"Classroom '{room_name}' is already booked on {day_of_week.value} "
            f"from {room_conflict.start_time.strftime('%H:%M')} to {room_conflict.end_time.strftime('%H:%M')} "
            f"for course '{subj_name}'."
        )
        return True, "CLASSROOM_OVERLAP", details

    # --------------------------------------------------------------------------
    # Check 2: Teacher Double-Booking (across all classrooms)
    # --------------------------------------------------------------------------
    teacher_query = (
        select(ScheduleSlot)
        .join(ScheduleSlot.teacher_assignment)
        .options(
            selectinload(ScheduleSlot.teacher_assignment).selectinload(TeacherAssignment.subject),
            selectinload(ScheduleSlot.classroom),
        )
        .where(
            ScheduleSlot.academic_year_id == academic_year_id,
            TeacherAssignment.teacher_id == teacher_id,
            ScheduleSlot.day_of_week == day_of_week,
            ScheduleSlot.is_deleted.is_(False),
            ScheduleSlot.is_active.is_(True),
            ScheduleSlot.start_time < end_time,
            ScheduleSlot.end_time > start_time,
        )
    )
    if exclude_slot_id:
        teacher_query = teacher_query.where(ScheduleSlot.id != exclude_slot_id)

    teacher_conflict_res = await db.execute(teacher_query)
    teacher_conflict = teacher_conflict_res.scalar_one_or_none()

    if teacher_conflict:
        subj_name = (
            teacher_conflict.teacher_assignment.subject.title
            if teacher_conflict.teacher_assignment and teacher_conflict.teacher_assignment.subject
            else "Another Subject"
        )
        other_classroom = teacher_conflict.classroom.name if teacher_conflict.classroom else "another section"
        details = (
            f"The assigned instructor is already teaching course '{subj_name}' in '{other_classroom}' "
            f"on {day_of_week.value} from {teacher_conflict.start_time.strftime('%H:%M')} "
            f"to {teacher_conflict.end_time.strftime('%H:%M')}."
        )
        return True, "TEACHER_OVERLAP", details

    return False, None, None


# ------------------------------------------------------------------------------
# 2. Dynamic Daily Timeline Resolution Engine (Merged Representation)
# ------------------------------------------------------------------------------
async def resolve_daily_timeline(
    db: AsyncSession,
    target_date: date,
    classroom_id: Optional[uuid.UUID] = None,
    teacher_id: Optional[uuid.UUID] = None,
    student_id: Optional[uuid.UUID] = None,
    academic_year_id: Optional[uuid.UUID] = None,
) -> List[DailyTimelineItem]:
    """
    Compiles the dynamic, real-time daily operational schedule for a specific date.
    Fetches recurring baseline slots and overlays active daily exceptions (substitutions,
    cancellations, room migrations, and time adjustments).
    """

    # 1. Resolve Academic Year if not explicitly passed
    if not academic_year_id:
        year_res = await db.execute(
            select(AcademicYear).where(
                AcademicYear.is_current.is_(True),
                AcademicYear.is_deleted.is_(False),
            )
        )
        current_year = year_res.scalar_one_or_none()
        if current_year:
            academic_year_id = current_year.id
        else:
            return []

    # 2. If student_id is provided, resolve student's active classroom enrollment
    if student_id:
        enrollment_res = await db.execute(
            select(ClassroomEnrollment).where(
                ClassroomEnrollment.student_id == student_id,
                ClassroomEnrollment.academic_year_id == academic_year_id,
                ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
                ClassroomEnrollment.is_deleted.is_(False),
            )
        )
        enrollment = enrollment_res.scalar_one_or_none()
        if not enrollment:
            return []
        classroom_id = enrollment.classroom_id

    # 3. Determine day of week
    dow = get_day_of_week_from_date(target_date)

    # 4. Query Baseline Schedule Slots with eager loads
    slot_query = (
        select(ScheduleSlot)
        .options(
            selectinload(ScheduleSlot.classroom),
            selectinload(ScheduleSlot.teacher_assignment).selectinload(TeacherAssignment.subject),
            selectinload(ScheduleSlot.teacher_assignment)
            .selectinload(TeacherAssignment.teacher)
            .selectinload(TeacherProfile.user),
        )
        .where(
            ScheduleSlot.academic_year_id == academic_year_id,
            ScheduleSlot.day_of_week == dow,
            ScheduleSlot.is_deleted.is_(False),
            ScheduleSlot.is_active.is_(True),
        )
    )

    if classroom_id:
        slot_query = slot_query.where(ScheduleSlot.classroom_id == classroom_id)

    if teacher_id:
        slot_query = slot_query.join(ScheduleSlot.teacher_assignment).where(
            TeacherAssignment.teacher_id == teacher_id
        )

    slots_res = await db.execute(slot_query)
    slots = list(slots_res.scalars().all())

    if not slots:
        return []

    slot_ids = [s.id for s in slots]

    # 5. Fetch Daily Overrides for this specific calendar date
    override_query = (
        select(DailyScheduleOverride)
        .options(
            selectinload(DailyScheduleOverride.substitute_teacher).selectinload(TeacherProfile.user),
        )
        .where(
            DailyScheduleOverride.schedule_slot_id.in_(slot_ids),
            DailyScheduleOverride.override_date == target_date,
            DailyScheduleOverride.is_deleted.is_(False),
        )
    )
    overrides_res = await db.execute(override_query)
    overrides_list = overrides_res.scalars().all()
    override_map = {ov.schedule_slot_id: ov for ov in overrides_list}

    # 6. Merge baseline slots with daily overrides into unified DailyTimelineItem DTOs
    timeline_items: List[DailyTimelineItem] = []

    for slot in slots:
        assignment = slot.teacher_assignment
        subject = assignment.subject if assignment else None
        classroom = slot.classroom
        teacher = assignment.teacher if assignment else None
        teacher_user = teacher.user if teacher else None

        orig_teacher_name = (
            f"{teacher_user.first_name} {teacher_user.last_name}".strip()
            if teacher_user
            else "Staff Instructor"
        )
        orig_teacher_id = teacher.id if teacher else uuid.uuid4()

        subj_code = subject.code if subject else "N/A"
        subj_title = subject.title if subject else "General Session"
        subj_id = subject.id if subject else uuid.uuid4()
        c_name = classroom.name if classroom else "Classroom"
        default_room = slot.room_override or (classroom.room_number if classroom else "TBA") or "TBA"

        override = override_map.get(slot.id)

        if override:
            is_cancelled = override.is_cancelled
            cancellation_reason = override.reason if is_cancelled else None
            effective_start = override.custom_start_time or slot.start_time
            effective_end = override.custom_end_time or slot.end_time
            effective_room = override.new_room or default_room
            is_rescheduled = bool(override.custom_start_time or override.custom_end_time)

            sub_teacher_name: Optional[str] = None
            if override.substitute_teacher and override.substitute_teacher.user:
                sub_u = override.substitute_teacher.user
                sub_teacher_name = f"{sub_u.first_name} {sub_u.last_name}".strip()

            is_sub = override.substitute_teacher_id is not None
            effective_teacher_name = sub_teacher_name if is_sub and sub_teacher_name else orig_teacher_name

            item = DailyTimelineItem(
                slot_id=slot.id,
                date=target_date,
                day_of_week=dow,
                start_time=effective_start,
                end_time=effective_end,
                subject_id=subj_id,
                subject_code=subj_code,
                subject_title=subj_title,
                classroom_id=slot.classroom_id,
                classroom_name=c_name,
                room=effective_room,
                original_teacher_id=orig_teacher_id,
                original_teacher_name=orig_teacher_name,
                is_substituted=is_sub,
                substitute_teacher_id=override.substitute_teacher_id,
                substitute_teacher_name=sub_teacher_name,
                effective_teacher_name=effective_teacher_name,
                is_cancelled=is_cancelled,
                cancellation_reason=cancellation_reason,
                is_rescheduled=is_rescheduled,
                has_override=True,
                override_id=override.id,
            )
        else:
            item = DailyTimelineItem(
                slot_id=slot.id,
                date=target_date,
                day_of_week=dow,
                start_time=slot.start_time,
                end_time=slot.end_time,
                subject_id=subj_id,
                subject_code=subj_code,
                subject_title=subj_title,
                classroom_id=slot.classroom_id,
                classroom_name=c_name,
                room=default_room,
                original_teacher_id=orig_teacher_id,
                original_teacher_name=orig_teacher_name,
                is_substituted=False,
                substitute_teacher_id=None,
                substitute_teacher_name=None,
                effective_teacher_name=orig_teacher_name,
                is_cancelled=False,
                cancellation_reason=None,
                is_rescheduled=False,
                has_override=False,
                override_id=None,
            )

        timeline_items.append(item)

    # Sort items chronologically by effective start time
    timeline_items.sort(key=lambda x: x.start_time)
    return timeline_items


# ------------------------------------------------------------------------------
# 3. Real-Time Change Notification Dispatcher
# ------------------------------------------------------------------------------
async def broadcast_schedule_change_notifications(
    db: AsyncSession,
    override: DailyScheduleOverride,
    slot: ScheduleSlot,
) -> int:
    """
    Identifies all students enrolled in the affected classroom section, resolves their
    linked parents via ParentStudentRelation, and batch-creates ScheduleNotification
    records across all parties.
    """

    # 1. Eager load slot relationships if not already attached
    slot_res = await db.execute(
        select(ScheduleSlot)
        .options(
            selectinload(ScheduleSlot.classroom),
            selectinload(ScheduleSlot.teacher_assignment).selectinload(TeacherAssignment.subject),
            selectinload(ScheduleSlot.teacher_assignment)
            .selectinload(TeacherAssignment.teacher)
            .selectinload(TeacherProfile.user),
        )
        .where(ScheduleSlot.id == slot.id)
    )
    full_slot = slot_res.scalar_one_or_none() or slot

    subject_title = (
        full_slot.teacher_assignment.subject.title
        if full_slot.teacher_assignment and full_slot.teacher_assignment.subject
        else "Class"
    )
    classroom_name = full_slot.classroom.name if full_slot.classroom else "Classroom"
    formatted_date = override.override_date.strftime("%Y-%m-%d")

    # 2. Determine Change Type and craft contextual message
    if override.is_cancelled:
        change_type = ChangeType.CANCELLATION
        title = f"Class Cancelled: {subject_title}"
        reason_text = f" Reason: {override.reason}" if override.reason else ""
        message = (
            f"The {subject_title} class scheduled for {classroom_name} on {formatted_date} "
            f"at {full_slot.start_time.strftime('%H:%M')} has been CANCELLED.{reason_text}"
        )
    elif override.substitute_teacher_id:
        change_type = ChangeType.SUBSTITUTION
        # Eager load substitute user
        sub_res = await db.execute(
            select(TeacherProfile)
            .options(selectinload(TeacherProfile.user))
            .where(TeacherProfile.id == override.substitute_teacher_id)
        )
        sub_prof = sub_res.scalar_one_or_none()
        sub_name = (
            f"{sub_prof.user.first_name} {sub_prof.user.last_name}".strip()
            if sub_prof and sub_prof.user
            else "a substitute teacher"
        )
        title = f"Teacher Substitution: {subject_title}"
        message = (
            f"Please be advised that {subject_title} for {classroom_name} on {formatted_date} "
            f"will be instructed by {sub_name}."
        )
    elif override.custom_start_time or override.custom_end_time:
        change_type = ChangeType.TIME_CHANGE
        start_str = (override.custom_start_time or full_slot.start_time).strftime("%H:%M")
        end_str = (override.custom_end_time or full_slot.end_time).strftime("%H:%M")
        title = f"Time Rescheduled: {subject_title}"
        message = (
            f"{subject_title} for {classroom_name} on {formatted_date} has been rescheduled to "
            f"{start_str} - {end_str}."
        )
    elif override.new_room:
        change_type = ChangeType.ROOM_CHANGE
        title = f"Room Relocation: {subject_title}"
        message = (
            f"{subject_title} for {classroom_name} on {formatted_date} has been relocated to room {override.new_room}."
        )
    else:
        change_type = ChangeType.GENERAL
        title = f"Schedule Update: {subject_title}"
        message = (
            f"Schedule modification logged for {subject_title} in {classroom_name} on {formatted_date}: "
            f"{override.reason or 'Schedule updated.'}"
        )

    # 3. Find all active students enrolled in this classroom section
    enrollments_res = await db.execute(
        select(ClassroomEnrollment)
        .options(
            selectinload(ClassroomEnrollment.student).selectinload(StudentProfile.user),
            selectinload(ClassroomEnrollment.student)
            .selectinload(StudentProfile.parent_relations)
            .selectinload(ParentStudentRelation.parent)
            .selectinload(ParentProfile.user),
        )
        .where(
            ClassroomEnrollment.classroom_id == full_slot.classroom_id,
            ClassroomEnrollment.academic_year_id == full_slot.academic_year_id,
            ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
            ClassroomEnrollment.is_deleted.is_(False),
        )
    )
    enrollments = enrollments_res.scalars().all()

    recipient_user_ids: set[uuid.UUID] = set()

    for enr in enrollments:
        if enr.student and enr.student.user_id:
            recipient_user_ids.add(enr.student.user_id)

        # Collect linked parents
        if enr.student and enr.student.parent_relations:
            for rel in enr.student.parent_relations:
                if rel.parent and rel.parent.user_id:
                    recipient_user_ids.add(rel.parent.user_id)

    # 4. Batch construct notifications
    notifications: List[ScheduleNotification] = [
        ScheduleNotification(
            recipient_user_id=uid,
            schedule_override_id=override.id,
            title=title,
            message=message,
            change_type=change_type,
            is_read=False,
            sent_at=datetime.utcnow(),
        )
        for uid in recipient_user_ids
    ]

    if notifications:
        db.add_all(notifications)
        await db.commit()

    return len(notifications)
