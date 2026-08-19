"""
NextGen School Management Platform - Assignment Lifecycle & Evaluation Service
High-performance async business logic handling teacher ownership verification, student enrollment validation,
anti-tamper submission deadline enforcement, score boundary grading, and zero N+1 student feed synthesis.
"""

from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Tuple
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.models.academic import (
    AcademicYear,
    Classroom,
    ClassroomEnrollment,
    EnrollmentStatus,
    Subject,
    TeacherAssignment,
)
from app.models.assignment import Assignment, AssignmentSubmission, SubmissionStatus
from app.models.user import (
    ParentProfile,
    ParentStudentRelation,
    StudentProfile,
    TeacherProfile,
    User,
    UserRole,
)
from app.schemas.assignment import (
    AssignmentDetailRead,
    AssignmentRead,
    AssignmentStatistics,
    FileAttachmentMetadata,
    StudentAssignmentFeedItem,
    StudentInfoBrief,
    SubmissionRead,
)


# ------------------------------------------------------------------------------
# 1. Verification & Security Guard Functions
# ------------------------------------------------------------------------------
async def verify_teacher_assignment_ownership(
    db: AsyncSession,
    teacher_id: uuid.UUID,
    teacher_assignment_id: uuid.UUID,
    classroom_id: Optional[uuid.UUID] = None,
    is_admin: bool = False,
) -> TeacherAssignment:
    """
    Verifies that the teacher is allocated to the given course/classroom in TeacherAssignment.
    Bypassed if user is an authorized administrator.
    """
    query = (
        select(TeacherAssignment)
        .options(
            joinedload(TeacherAssignment.subject),
            joinedload(TeacherAssignment.classroom),
            joinedload(TeacherAssignment.teacher),
        )
        .where(
            TeacherAssignment.id == teacher_assignment_id,
            TeacherAssignment.is_deleted.is_(False),
        )
    )
    result = await db.execute(query)
    teacher_assignment = result.scalar_one_or_none()

    if not teacher_assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Teacher course allocation with ID {teacher_assignment_id} does not exist.",
        )

    if not is_admin and teacher_assignment.teacher_id != teacher_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: You are not the assigned instructor for this course offering.",
        )

    if classroom_id and teacher_assignment.classroom_id != classroom_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Course allocation {teacher_assignment_id} does not belong to classroom {classroom_id}.",
        )

    return teacher_assignment


async def verify_student_classroom_enrollment(
    db: AsyncSession,
    student_id: uuid.UUID,
    classroom_id: uuid.UUID,
) -> ClassroomEnrollment:
    """
    Verifies that the student has an ACTIVE enrollment in the specified classroom.
    """
    query = select(ClassroomEnrollment).where(
        ClassroomEnrollment.student_id == student_id,
        ClassroomEnrollment.classroom_id == classroom_id,
        ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
        ClassroomEnrollment.is_deleted.is_(False),
    )
    result = await db.execute(query)
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Student is not actively enrolled in this classroom.",
        )

    return enrollment


async def verify_parent_student_relationship(
    db: AsyncSession,
    parent_user_id: uuid.UUID,
    student_id: uuid.UUID,
) -> ParentStudentRelation:
    """
    Verifies legal guardian custody relationship between parent user and target student.
    Enforces strict zero-trust authorization on parent endpoints.
    """
    query = (
        select(ParentStudentRelation)
        .join(ParentProfile, ParentStudentRelation.parent_id == ParentProfile.id)
        .where(
            ParentProfile.user_id == parent_user_id,
            ParentStudentRelation.student_id == student_id,
            ParentStudentRelation.is_deleted.is_(False),
            ParentProfile.is_deleted.is_(False),
        )
    )
    result = await db.execute(query)
    relation = result.scalar_one_or_none()

    if not relation:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You do not have verified parental or guardian access for this student.",
        )

    return relation


# ------------------------------------------------------------------------------
# 2. Assignment Management Service Layer
# ------------------------------------------------------------------------------
async def create_assignment_service(
    db: AsyncSession,
    teacher_assignment_id: uuid.UUID,
    classroom_id: uuid.UUID,
    academic_year_id: uuid.UUID,
    title: str,
    description: str,
    max_score: Decimal,
    due_datetime: datetime,
    allow_late_submissions: bool,
    attachment_files: List[Dict[str, Any]],
    is_published: bool,
    current_user: User,
) -> AssignmentRead:
    """Creates a new homework assignment after verifying course ownership."""
    is_admin = current_user.role == UserRole.ADMIN
    teacher_id = current_user.teacher_profile.id if current_user.teacher_profile else None

    if not is_admin and not teacher_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only teachers or administrators may create assignments.",
        )

    # Verify teacher assignment ownership
    teacher_assignment = await verify_teacher_assignment_ownership(
        db=db,
        teacher_id=teacher_id if teacher_id else uuid.uuid4(),
        teacher_assignment_id=teacher_assignment_id,
        classroom_id=classroom_id,
        is_admin=is_admin,
    )

    # Verify classroom exists and is active
    classroom = await db.get(Classroom, classroom_id)
    if not classroom or classroom.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Classroom {classroom_id} not found.",
        )

    # Verify academic year exists
    academic_year = await db.get(AcademicYear, academic_year_id)
    if not academic_year or academic_year.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Academic year {academic_year_id} not found.",
        )

    new_assignment = Assignment(
        teacher_assignment_id=teacher_assignment_id,
        classroom_id=classroom_id,
        academic_year_id=academic_year_id,
        title=title,
        description=description,
        max_score=max_score,
        due_datetime=due_datetime,
        allow_late_submissions=allow_late_submissions,
        attachment_files=attachment_files,
        is_published=is_published,
    )

    db.add(new_assignment)
    await db.commit()
    await db.refresh(new_assignment)

    # Fetch with loaded relationships for response representation
    return await get_assignment_by_id_service(db, new_assignment.id)


async def get_assignment_by_id_service(
    db: AsyncSession,
    assignment_id: uuid.UUID,
) -> AssignmentRead:
    """Retrieves an assignment by ID with denormalized course metadata."""
    query = (
        select(Assignment)
        .options(
            joinedload(Assignment.classroom),
            joinedload(Assignment.teacher_assignment).joinedload(TeacherAssignment.subject),
            joinedload(Assignment.teacher_assignment).joinedload(TeacherAssignment.teacher).joinedload(TeacherProfile.user),
        )
        .where(
            Assignment.id == assignment_id,
            Assignment.is_deleted.is_(False),
        )
    )
    result = await db.execute(query)
    assignment = result.scalar_one_or_none()

    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assignment with ID {assignment_id} not found.",
        )

    teacher_user = assignment.teacher_assignment.teacher.user if assignment.teacher_assignment and assignment.teacher_assignment.teacher else None
    teacher_name = teacher_user.full_name if teacher_user else "N/A"

    return AssignmentRead(
        id=assignment.id,
        teacher_assignment_id=assignment.teacher_assignment_id,
        classroom_id=assignment.classroom_id,
        academic_year_id=assignment.academic_year_id,
        title=assignment.title,
        description=assignment.description,
        max_score=assignment.max_score,
        due_datetime=assignment.due_datetime,
        allow_late_submissions=assignment.allow_late_submissions,
        attachment_files=[FileAttachmentMetadata(**att) for att in assignment.attachment_files],
        is_published=assignment.is_published,
        created_at=assignment.created_at,
        updated_at=assignment.updated_at,
        subject_title=assignment.teacher_assignment.subject.title if assignment.teacher_assignment and assignment.teacher_assignment.subject else None,
        subject_code=assignment.teacher_assignment.subject.code if assignment.teacher_assignment and assignment.teacher_assignment.subject else None,
        teacher_name=teacher_name,
        classroom_name=assignment.classroom.name if assignment.classroom else None,
    )


async def get_assignment_detail_with_stats(
    db: AsyncSession,
    assignment_id: uuid.UUID,
) -> AssignmentDetailRead:
    """Calculates aggregate submission metrics and average score for teacher dashboard."""
    base_read = await get_assignment_by_id_service(db, assignment_id)

    # 1. Total active students in classroom
    enrolled_count_query = select(func.count(ClassroomEnrollment.id)).where(
        ClassroomEnrollment.classroom_id == base_read.classroom_id,
        ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
        ClassroomEnrollment.is_deleted.is_(False),
    )
    total_assigned = (await db.execute(enrolled_count_query)).scalar() or 0

    # 2. Total submissions
    submissions_count_query = select(func.count(AssignmentSubmission.id)).where(
        AssignmentSubmission.assignment_id == assignment_id,
        AssignmentSubmission.is_deleted.is_(False),
    )
    total_submitted = (await db.execute(submissions_count_query)).scalar() or 0

    # 3. Graded submissions and average score
    graded_stats_query = select(
        func.count(AssignmentSubmission.id),
        func.avg(AssignmentSubmission.score),
    ).where(
        AssignmentSubmission.assignment_id == assignment_id,
        AssignmentSubmission.status == SubmissionStatus.GRADED,
        AssignmentSubmission.is_deleted.is_(False),
    )
    graded_row = (await db.execute(graded_stats_query)).one_or_none()
    total_graded = graded_row[0] if graded_row else 0
    avg_score_raw = graded_row[1] if graded_row and graded_row[1] is not None else None
    avg_score = Decimal(str(round(avg_score_raw, 2))) if avg_score_raw is not None else None

    submission_rate = (total_submitted / total_assigned * 100.0) if total_assigned > 0 else 0.0

    stats = AssignmentStatistics(
        total_assigned=total_assigned,
        total_submitted=total_submitted,
        total_graded=total_graded,
        average_score=avg_score,
        submission_rate_percent=round(submission_rate, 1),
    )

    return AssignmentDetailRead(
        **base_read.model_dump(),
        stats=stats,
    )


# ------------------------------------------------------------------------------
# 3. Submission & Grading Service Layer
# ------------------------------------------------------------------------------
async def process_submission(
    db: AsyncSession,
    assignment_id: uuid.UUID,
    student_id: uuid.UUID,
    content_text: Optional[str],
    attachment_files: List[Dict[str, Any]],
) -> SubmissionRead:
    """
    Submits or re-submits homework for a student.
    Enforces anti-tamper constraints (cannot edit graded submissions) and deadline rules.
    """
    # 1. Fetch assignment
    assignment_query = select(Assignment).where(
        Assignment.id == assignment_id,
        Assignment.is_deleted.is_(False),
    )
    assignment_res = await db.execute(assignment_query)
    assignment = assignment_res.scalar_one_or_none()

    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assignment with ID {assignment_id} does not exist.",
        )

    if not assignment.is_published:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This assignment has not yet been published by the instructor.",
        )

    # 2. Verify student is enrolled in the assignment's classroom
    await verify_student_classroom_enrollment(
        db=db,
        student_id=student_id,
        classroom_id=assignment.classroom_id,
    )

    # 3. Deadline check
    now_utc = datetime.now(timezone.utc)
    due_tz = assignment.due_datetime if assignment.due_datetime.tzinfo else assignment.due_datetime.replace(tzinfo=timezone.utc)
    is_late = now_utc > due_tz

    if is_late and not assignment.allow_late_submissions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission rejected: The deadline for this assignment has passed and late submissions are disabled.",
        )

    determined_status = SubmissionStatus.LATE if is_late else SubmissionStatus.SUBMITTED

    # 4. Check for existing submission
    existing_sub_query = select(AssignmentSubmission).where(
        AssignmentSubmission.assignment_id == assignment_id,
        AssignmentSubmission.student_id == student_id,
        AssignmentSubmission.is_deleted.is_(False),
    )
    existing_sub_res = await db.execute(existing_sub_query)
    existing_submission = existing_res = existing_sub_res.scalar_one_or_none()

    if existing_submission:
        # Anti-tamper check: cannot edit already graded submission
        if existing_submission.status == SubmissionStatus.GRADED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Submission cannot be modified: Your work has already been evaluated and graded by the teacher.",
            )

        # Update existing submission
        existing_submission.content_text = content_text
        existing_submission.attachment_files = attachment_files
        existing_submission.submission_datetime = now_utc
        existing_submission.status = SubmissionStatus.RESUBMITTED if not is_late else SubmissionStatus.LATE
        await db.commit()
        await db.refresh(existing_submission)
        target_sub_id = existing_submission.id
    else:
        # Insert new submission
        new_sub = AssignmentSubmission(
            assignment_id=assignment_id,
            student_id=student_id,
            submission_datetime=now_utc,
            content_text=content_text,
            attachment_files=attachment_files,
            status=determined_status,
        )
        db.add(new_sub)
        await db.commit()
        await db.refresh(new_sub)
        target_sub_id = new_sub.id

    # Return complete SubmissionRead with eager-loaded student identity
    return await get_submission_by_id_service(db, target_sub_id)


async def get_submission_by_id_service(
    db: AsyncSession,
    submission_id: uuid.UUID,
) -> SubmissionRead:
    """Fetches submission with student profile and teacher details."""
    query = (
        select(AssignmentSubmission)
        .options(
            joinedload(AssignmentSubmission.student).joinedload(StudentProfile.user),
            joinedload(AssignmentSubmission.graded_by_teacher).joinedload(TeacherProfile.user),
        )
        .where(
            AssignmentSubmission.id == submission_id,
            AssignmentSubmission.is_deleted.is_(False),
        )
    )
    result = await db.execute(query)
    sub = result.scalar_one_or_none()

    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Submission with ID {submission_id} not found.",
        )

    student_brief = None
    if sub.student and sub.student.user:
        student_brief = StudentInfoBrief(
            student_id=sub.student.id,
            user_id=sub.student.user.id,
            student_number=sub.student.student_number,
            full_name=sub.student.user.full_name,
            national_code=sub.student.user.national_code,
        )

    teacher_name = None
    if sub.graded_by_teacher and sub.graded_by_teacher.user:
        teacher_name = sub.graded_by_teacher.user.full_name

    return SubmissionRead(
        id=sub.id,
        assignment_id=sub.assignment_id,
        student_id=sub.student_id,
        submission_datetime=sub.submission_datetime,
        content_text=sub.content_text,
        attachment_files=[FileAttachmentMetadata(**f) for f in sub.attachment_files],
        status=sub.status,
        score=sub.score,
        teacher_feedback=sub.teacher_feedback,
        graded_at=sub.graded_at,
        graded_by_teacher_id=sub.graded_by_teacher_id,
        graded_by_teacher_name=teacher_name,
        created_at=sub.created_at,
        updated_at=sub.updated_at,
        student=student_brief,
    )


async def grade_submission(
    db: AsyncSession,
    submission_id: uuid.UUID,
    grading_teacher_id: uuid.UUID,
    score: Decimal,
    teacher_feedback: Optional[str],
    is_admin: bool = False,
) -> SubmissionRead:
    """
    Evaluates a student submission, validating score bounds (0 <= score <= max_score).
    Enforces course ownership for teachers.
    """
    query = (
        select(AssignmentSubmission)
        .options(
            joinedload(AssignmentSubmission.assignment).joinedload(Assignment.teacher_assignment),
        )
        .where(
            AssignmentSubmission.id == submission_id,
            AssignmentSubmission.is_deleted.is_(False),
        )
    )
    result = await db.execute(query)
    submission = result.scalar_one_or_none()

    if not submission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Submission with ID {submission_id} does not exist.",
        )

    assignment = submission.assignment
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent assignment for this submission could not be resolved.",
        )

    # Verify instructor course ownership
    if not is_admin:
        if assignment.teacher_assignment.teacher_id != grading_teacher_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: You are not authorized to grade submissions for courses you do not teach.",
            )

    # Grade Boundary Guard: 0 <= score <= max_score
    if score < Decimal("0.00") or score > assignment.max_score:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid score: Score {score} must be between 0.00 and {assignment.max_score}.",
        )

    # Apply grading update
    submission.score = score
    submission.teacher_feedback = teacher_feedback
    submission.graded_at = datetime.now(timezone.utc)
    submission.graded_by_teacher_id = grading_teacher_id if not is_admin else (grading_teacher_id or None)
    submission.status = SubmissionStatus.GRADED

    await db.commit()
    await db.refresh(submission)

    return await get_submission_by_id_service(db, submission.id)


# ------------------------------------------------------------------------------
# 4. Student & Parent Unified Feed Service (Zero N+1 Query)
# ------------------------------------------------------------------------------
async def get_student_assignment_feed(
    db: AsyncSession,
    student_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = None,
) -> List[StudentAssignmentFeedItem]:
    """
    Fetches all assignments for the student's active classroom alongside their respective
    submission and evaluation states in a single optimized database roundtrip.
    """
    # 1. Resolve student active classroom enrollment
    enrollment_query = select(ClassroomEnrollment).where(
        ClassroomEnrollment.student_id == student_id,
        ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
        ClassroomEnrollment.is_deleted.is_(False),
    )
    if academic_year_id:
        enrollment_query = enrollment_query.where(ClassroomEnrollment.academic_year_id == academic_year_id)

    enrollment_res = await db.execute(enrollment_query)
    enrollment = enrollment_res.scalar_one_or_none()

    if not enrollment:
        return []

    target_classroom_id = enrollment.classroom_id

    # 2. Single join query: Fetch published assignments for classroom + student's submission
    query = (
        select(
            Assignment,
            AssignmentSubmission,
            Subject.title.label("subject_title"),
            Subject.code.label("subject_code"),
            User.first_name.label("teacher_first_name"),
            User.last_name.label("teacher_last_name"),
            Classroom.name.label("classroom_name"),
        )
        .join(TeacherAssignment, Assignment.teacher_assignment_id == TeacherAssignment.id)
        .join(Subject, TeacherAssignment.subject_id == Subject.id)
        .join(TeacherProfile, TeacherAssignment.teacher_id == TeacherProfile.id)
        .join(User, TeacherProfile.user_id == User.id)
        .join(Classroom, Assignment.classroom_id == Classroom.id)
        .outerjoin(
            AssignmentSubmission,
            (AssignmentSubmission.assignment_id == Assignment.id)
            & (AssignmentSubmission.student_id == student_id)
            & (AssignmentSubmission.is_deleted.is_(False)),
        )
        .where(
            Assignment.classroom_id == target_classroom_id,
            Assignment.is_published.is_(True),
            Assignment.is_deleted.is_(False),
        )
        .order_by(Assignment.due_datetime.asc())
    )

    result = await db.execute(query)
    rows = result.all()

    now_utc = datetime.now(timezone.utc)
    feed_items: List[StudentAssignmentFeedItem] = []

    for assignment, submission, subj_title, subj_code, t_first, t_last, c_name in rows:
        due_tz = assignment.due_datetime if assignment.due_datetime.tzinfo else assignment.due_datetime.replace(tzinfo=timezone.utc)
        is_overdue = now_utc > due_tz

        if submission:
            current_status = submission.status
            can_submit = submission.status != SubmissionStatus.GRADED and (not is_overdue or assignment.allow_late_submissions)
            submitted_at = submission.submission_datetime
            student_text = submission.content_text
            student_files = [FileAttachmentMetadata(**f) for f in submission.attachment_files]
            score = submission.score
            feedback = submission.teacher_feedback
            graded_at = submission.graded_at
            sub_id = submission.id
        else:
            current_status = SubmissionStatus.MISSED if (is_overdue and not assignment.allow_late_submissions) else SubmissionStatus.PENDING
            can_submit = not is_overdue or assignment.allow_late_submissions
            submitted_at = None
            student_text = None
            student_files = []
            score = None
            feedback = None
            graded_at = None
            sub_id = None

        teacher_name = f"{t_first} {t_last}".strip()

        feed_items.append(
            StudentAssignmentFeedItem(
                id=assignment.id,
                title=assignment.title,
                description=assignment.description,
                max_score=assignment.max_score,
                due_datetime=assignment.due_datetime,
                allow_late_submissions=assignment.allow_late_submissions,
                attachment_files=[FileAttachmentMetadata(**f) for f in assignment.attachment_files],
                subject_title=subj_title,
                subject_code=subj_code,
                teacher_name=teacher_name,
                classroom_name=c_name,
                submission_status=current_status,
                is_overdue=is_overdue,
                can_submit=can_submit,
                submission_id=sub_id,
                submitted_at=submitted_at,
                student_content_text=student_text,
                student_attachments=student_files,
                score=score,
                teacher_feedback=feedback,
                graded_at=graded_at,
                graded_by_teacher_name=teacher_name if current_status == SubmissionStatus.GRADED else None,
            )
        )

    return feed_items
