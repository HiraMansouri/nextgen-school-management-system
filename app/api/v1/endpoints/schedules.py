"""
NextGen School Management Platform - Weekly Timetable & Schedule Overrides Router
High-performance async route controllers handling Baseline Schedule Slots,
Collision-Guarded Timetable Insertion, Daily Exceptions/Overrides,
Parent/Student/Teacher Scoped Daily Lineups, and Real-Time Change Notifications.
"""

from datetime import date, datetime
from typing import Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import (
    get_current_active_user,
    get_db,
    require_admin,
    require_teacher_or_admin,
)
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
    UserRole,
)
from app.schemas.schedule import (
    BulkMarkNotificationsAsReadRequest,
    DailyScheduleOverrideCreate,
    DailyScheduleOverrideRead,
    DailyTimelineItem,
    ScheduleNotificationRead,
    ScheduleSlotCreate,
    ScheduleSlotRead,
    WeeklyClassroomScheduleRead,
)
from app.services.schedule_service import (
    broadcast_schedule_change_notifications,
    check_schedule_collision,
    resolve_daily_timeline,
)

router = APIRouter(prefix="/schedules", tags=["Weekly Timetables & Daily Overrides"])


# ------------------------------------------------------------------------------
# 1. Baseline Schedule Slot Management
# ------------------------------------------------------------------------------
@router.post(
    "/slots",
    response_model=ScheduleSlotRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
    summary="Create Baseline Schedule Slot with Collision Detection Guard",
)
async def create_schedule_slot(
    payload: ScheduleSlotCreate,
    db: AsyncSession = Depends(get_db),
) -> ScheduleSlotRead:
    """
    Creates a recurring weekly timetable period.
    Performs algorithmic collision checking on classroom and instructor time windows.
    """
    # 1. Validate TeacherAssignment existence & coherence
    assign_res = await db.execute(
        select(TeacherAssignment)
        .options(
            selectinload(TeacherAssignment.subject),
            selectinload(TeacherAssignment.teacher).selectinload(TeacherProfile.user),
            selectinload(TeacherAssignment.classroom),
        )
        .where(
            TeacherAssignment.id == payload.teacher_assignment_id,
            TeacherAssignment.classroom_id == payload.classroom_id,
            TeacherAssignment.academic_year_id == payload.academic_year_id,
            TeacherAssignment.is_deleted.is_(False),
        )
    )
    assignment = assign_res.scalar_one_or_none()
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TeacherAssignment matching the specified classroom and academic year not found.",
        )

    # 2. Run Collision Detection Engine
    has_collision, conflict_type, details = await check_schedule_collision(
        db=db,
        academic_year_id=payload.academic_year_id,
        classroom_id=payload.classroom_id,
        teacher_id=assignment.teacher_id,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
    )

    if has_collision:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Scheduling collision detected ({conflict_type}): {details}",
        )

    # 3. Create Slot
    slot = ScheduleSlot(
        classroom_id=payload.classroom_id,
        teacher_assignment_id=payload.teacher_assignment_id,
        academic_year_id=payload.academic_year_id,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        room_override=payload.room_override,
    )
    db.add(slot)
    await db.commit()
    await db.refresh(slot)

    teacher_user = assignment.teacher.user if assignment.teacher else None
    t_name = f"{teacher_user.first_name} {teacher_user.last_name}".strip() if teacher_user else "Instructor"
    c_room = payload.room_override or (assignment.classroom.room_number if assignment.classroom else None)

    return ScheduleSlotRead(
        id=slot.id,
        classroom_id=slot.classroom_id,
        teacher_assignment_id=slot.teacher_assignment_id,
        academic_year_id=slot.academic_year_id,
        day_of_week=slot.day_of_week,
        start_time=slot.start_time,
        end_time=slot.end_time,
        room_override=slot.room_override,
        is_active=slot.is_active,
        created_at=slot.created_at,
        updated_at=slot.updated_at,
        subject_id=assignment.subject_id,
        subject_code=assignment.subject.code if assignment.subject else None,
        subject_title=assignment.subject.title if assignment.subject else None,
        teacher_id=assignment.teacher_id,
        teacher_name=t_name,
        classroom_name=assignment.classroom.name if assignment.classroom else None,
        room_number=assignment.classroom.room_number if assignment.classroom else None,
        effective_room=c_room,
    )


@router.get(
    "/classroom/{classroom_id}/weekly",
    response_model=WeeklyClassroomScheduleRead,
    dependencies=[Depends(get_current_active_user)],
    summary="Get Full Weekly Timetable Grid for a Classroom",
)
async def get_classroom_weekly_schedule(
    classroom_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Optional Academic Year ID (defaults to current)"),
    db: AsyncSession = Depends(get_db),
) -> WeeklyClassroomScheduleRead:
    """
    Fetches the full 7-day weekly schedule for a classroom, structured by DayOfWeek.
    """
    # 1. Fetch Classroom and Academic Year
    c_res = await db.execute(
        select(Classroom).where(Classroom.id == classroom_id, Classroom.is_deleted.is_(False))
    )
    classroom = c_res.scalar_one_or_none()
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom section not found.")

    if not academic_year_id:
        academic_year_id = classroom.academic_year_id

    year_res = await db.execute(
        select(AcademicYear).where(AcademicYear.id == academic_year_id, AcademicYear.is_deleted.is_(False))
    )
    year = year_res.scalar_one_or_none()
    year_name = year.name if year else "Current Academic Year"

    # 2. Fetch all recurring schedule slots with eager-loading
    slots_res = await db.execute(
        select(ScheduleSlot)
        .options(
            selectinload(ScheduleSlot.classroom),
            selectinload(ScheduleSlot.teacher_assignment).selectinload(TeacherAssignment.subject),
            selectinload(ScheduleSlot.teacher_assignment)
            .selectinload(TeacherAssignment.teacher)
            .selectinload(TeacherProfile.user),
        )
        .where(
            ScheduleSlot.classroom_id == classroom_id,
            ScheduleSlot.academic_year_id == academic_year_id,
            ScheduleSlot.is_deleted.is_(False),
            ScheduleSlot.is_active.is_(True),
        )
        .order_by(ScheduleSlot.start_time.asc())
    )
    slots = slots_res.scalars().all()

    # 3. Organize by DayOfWeek
    days_map: Dict[DayOfWeek, List[ScheduleSlotRead]] = {day: [] for day in DayOfWeek}

    for s in slots:
        assign = s.teacher_assignment
        subj = assign.subject if assign else None
        teacher = assign.teacher if assign else None
        u = teacher.user if teacher else None
        t_name = f"{u.first_name} {u.last_name}".strip() if u else "Instructor"
        eff_room = s.room_override or (s.classroom.room_number if s.classroom else None)

        read_item = ScheduleSlotRead(
            id=s.id,
            classroom_id=s.classroom_id,
            teacher_assignment_id=s.teacher_assignment_id,
            academic_year_id=s.academic_year_id,
            day_of_week=s.day_of_week,
            start_time=s.start_time,
            end_time=s.end_time,
            room_override=s.room_override,
            is_active=s.is_active,
            created_at=s.created_at,
            updated_at=s.updated_at,
            subject_id=assign.subject_id if assign else None,
            subject_code=subj.code if subj else None,
            subject_title=subj.title if subj else None,
            teacher_id=assign.teacher_id if assign else None,
            teacher_name=t_name,
            classroom_name=s.classroom.name if s.classroom else None,
            room_number=s.classroom.room_number if s.classroom else None,
            effective_room=eff_room,
        )
        days_map[s.day_of_week].append(read_item)

    return WeeklyClassroomScheduleRead(
        classroom_id=classroom.id,
        classroom_name=classroom.name,
        academic_year_name=year_name,
        days=days_map,
        total_slots_count=len(slots),
    )


# ------------------------------------------------------------------------------
# 2. Daily Schedule Overrides & Real-Time Change Notifications
# ------------------------------------------------------------------------------
@router.post(
    "/overrides",
    response_model=DailyScheduleOverrideRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Daily Schedule Override & Broadcast Student/Parent Notifications",
)
async def create_daily_override(
    payload: DailyScheduleOverrideCreate,
    current_user: User = Depends(require_teacher_or_admin),
    db: AsyncSession = Depends(get_db),
) -> DailyScheduleOverrideRead:
    """
    Submits a daily schedule exception (cancellation, substitute teacher, room relocation,
    or custom timing) and triggers real-time change notifications to all enrolled students
    and their linked legal guardians.
    """
    # 1. Fetch baseline slot
    slot_res = await db.execute(
        select(ScheduleSlot)
        .options(
            selectinload(ScheduleSlot.teacher_assignment),
            selectinload(ScheduleSlot.classroom),
        )
        .where(
            ScheduleSlot.id == payload.schedule_slot_id,
            ScheduleSlot.is_deleted.is_(False),
        )
    )
    slot = slot_res.scalar_one_or_none()
    if not slot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target baseline ScheduleSlot not found.",
        )

    # 2. RBAC Ownership Verification: If TEACHER, verify they teach this course
    if current_user.role == UserRole.TEACHER:
        if not current_user.teacher_profile or (
            slot.teacher_assignment.teacher_id != current_user.teacher_profile.id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You may only issue daily overrides for courses assigned to you.",
            )

    academic_year_id = payload.academic_year_id or slot.academic_year_id

    # 3. If Substitute Teacher is specified, verify existence
    sub_name: Optional[str] = None
    if payload.substitute_teacher_id:
        sub_res = await db.execute(
            select(TeacherProfile)
            .options(selectinload(TeacherProfile.user))
            .where(
                TeacherProfile.id == payload.substitute_teacher_id,
                TeacherProfile.is_deleted.is_(False),
            )
        )
        sub_prof = sub_res.scalar_one_or_none()
        if not sub_prof:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Substitute teacher profile not found.",
            )
        if sub_prof.user:
            sub_name = f"{sub_prof.user.first_name} {sub_prof.user.last_name}".strip()

    # 4. Create and persist DailyScheduleOverride
    override = DailyScheduleOverride(
        schedule_slot_id=payload.schedule_slot_id,
        override_date=payload.override_date,
        academic_year_id=academic_year_id,
        is_cancelled=payload.is_cancelled,
        substitute_teacher_id=payload.substitute_teacher_id,
        custom_start_time=payload.custom_start_time,
        custom_end_time=payload.custom_end_time,
        new_room=payload.new_room,
        reason=payload.reason,
    )
    db.add(override)
    await db.commit()
    await db.refresh(override)

    # 5. Broadcast automated change notifications to students and parents
    await broadcast_schedule_change_notifications(db=db, override=override, slot=slot)

    return DailyScheduleOverrideRead(
        id=override.id,
        schedule_slot_id=override.schedule_slot_id,
        override_date=override.override_date,
        academic_year_id=override.academic_year_id,
        is_cancelled=override.is_cancelled,
        substitute_teacher_id=override.substitute_teacher_id,
        substitute_teacher_name=sub_name,
        custom_start_time=override.custom_start_time,
        custom_end_time=override.custom_end_time,
        new_room=override.new_room,
        reason=override.reason,
        created_at=override.created_at,
        updated_at=override.updated_at,
    )


# ------------------------------------------------------------------------------
# 3. Dynamic Role-Scoped Daily Schedule Lineup
# ------------------------------------------------------------------------------
@router.get(
    "/my-schedule/daily",
    response_model=List[DailyTimelineItem],
    dependencies=[Depends(get_current_active_user)],
    summary="Get Dynamic Resolved Daily Schedule for Authenticated User / Child",
)
async def get_my_daily_schedule(
    target_date: Optional[date] = Query(None, alias="date", description="Target calendar date (defaults to today)"),
    child_id: Optional[uuid.UUID] = Query(None, description="Required for PARENT role: target student UUID"),
    classroom_id: Optional[uuid.UUID] = Query(None, description="Optional filter for ADMIN role"),
    teacher_id: Optional[uuid.UUID] = Query(None, description="Optional filter for ADMIN role"),
    student_id: Optional[uuid.UUID] = Query(None, description="Optional filter for ADMIN role"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> List[DailyTimelineItem]:
    """
    Compiles the live resolved daily schedule according to caller role:
    - TEACHER: Scoped to courses taught or substituted by the authenticated instructor.
    - STUDENT: Scoped to the student's active classroom enrollment.
    - PARENT: Scoped to the authorized child's classroom (enforces legal custody via ParentStudentRelation).
    - ADMIN: Full administrative overview with custom filtering.
    """
    eval_date = target_date or date.today()

    if current_user.role == UserRole.TEACHER:
        if not current_user.teacher_profile:
            raise HTTPException(status_code=400, detail="Teacher profile missing for current account.")
        return await resolve_daily_timeline(
            db=db,
            target_date=eval_date,
            teacher_id=current_user.teacher_profile.id,
        )

    elif current_user.role == UserRole.STUDENT:
        if not current_user.student_profile:
            raise HTTPException(status_code=400, detail="Student profile missing for current account.")
        return await resolve_daily_timeline(
            db=db,
            target_date=eval_date,
            student_id=current_user.student_profile.id,
        )

    elif current_user.role == UserRole.PARENT:
        if not current_user.parent_profile:
            raise HTTPException(status_code=400, detail="Parent profile missing for current account.")
        if not child_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The 'child_id' query parameter is required for Parent schedule queries.",
            )

        # OWASP / ASVS Scoping Check: Verify Parent has authorized link to this student
        rel_res = await db.execute(
            select(ParentStudentRelation).where(
                ParentStudentRelation.parent_id == current_user.parent_profile.id,
                ParentStudentRelation.student_id == child_id,
                ParentStudentRelation.is_deleted.is_(False),
            )
        )
        relation = rel_res.scalar_one_or_none()
        if not relation:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You do not possess authorized custody/relation to view this student's schedule.",
            )

        return await resolve_daily_timeline(
            db=db,
            target_date=eval_date,
            student_id=child_id,
        )

    elif current_user.role == UserRole.ADMIN:
        return await resolve_daily_timeline(
            db=db,
            target_date=eval_date,
            classroom_id=classroom_id,
            teacher_id=teacher_id,
            student_id=student_id,
        )

    return []


# ------------------------------------------------------------------------------
# 4. Schedule Notification Endpoints
# ------------------------------------------------------------------------------
@router.get(
    "/notifications",
    response_model=List[ScheduleNotificationRead],
    dependencies=[Depends(get_current_active_user)],
    summary="Get Schedule Notifications for Authenticated User",
)
async def get_my_schedule_notifications(
    unread_only: bool = Query(False, description="Filter for unread notifications only"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> List[ScheduleNotificationRead]:
    """
    Fetches real-time schedule notifications dispatched to the current user account.
    """
    query = (
        select(ScheduleNotification)
        .where(
            ScheduleNotification.recipient_user_id == current_user.id,
            ScheduleNotification.is_deleted.is_(False),
        )
        .order_by(ScheduleNotification.sent_at.desc())
        .offset(offset)
        .limit(limit)
    )

    if unread_only:
        query = query.where(ScheduleNotification.is_read.is_(False))

    res = await db.execute(query)
    notifications = res.scalars().all()
    return list(notifications)


@router.patch(
    "/notifications/{notification_id}/read",
    response_model=ScheduleNotificationRead,
    dependencies=[Depends(get_current_active_user)],
    summary="Mark a Single Notification as Read",
)
async def mark_notification_as_read(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> ScheduleNotificationRead:
    """
    Marks a single notification as read by its recipient.
    """
    res = await db.execute(
        select(ScheduleNotification).where(
            ScheduleNotification.id == notification_id,
            ScheduleNotification.recipient_user_id == current_user.id,
            ScheduleNotification.is_deleted.is_(False),
        )
    )
    notif = res.scalar_one_or_none()
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or access denied.",
        )

    notif.is_read = True
    await db.commit()
    await db.refresh(notif)
    return notif


@router.post(
    "/notifications/mark-all-read",
    dependencies=[Depends(get_current_active_user)],
    summary="Mark All Notifications as Read for Authenticated User",
)
async def mark_all_notifications_as_read(
    payload: Optional[BulkMarkNotificationsAsReadRequest] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Acknowledges and marks all (or a batch of) unread notifications as read.
    """
    stmt = (
        update(ScheduleNotification)
        .where(
            ScheduleNotification.recipient_user_id == current_user.id,
            ScheduleNotification.is_read.is_(False),
            ScheduleNotification.is_deleted.is_(False),
        )
        .values(is_read=True)
    )

    if payload and payload.notification_ids:
        stmt = stmt.where(ScheduleNotification.id.in_(payload.notification_ids))

    result = await db.execute(stmt)
    await db.commit()

    return {
        "success": True,
        "marked_read_count": result.rowcount,
        "timestamp": datetime.utcnow().isoformat(),
    }
