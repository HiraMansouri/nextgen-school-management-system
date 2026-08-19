"""
NextGen School Management Platform - Assignment & Evaluation Router
High-performance async route controllers handling homework assignment publishing,
student submissions with multi-file attachment tracking, grading evaluation workflow,
and role-scoped personalized feeds for students, teachers, and legal guardians.
"""

from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.api.deps import (
    get_current_active_user,
    get_db,
    require_admin,
    require_student,
    require_teacher_or_admin,
)
from app.models.academic import Classroom, TeacherAssignment
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.user import StudentProfile, TeacherProfile, User, UserRole
from app.schemas.assignment import (
    AssignmentCreate,
    AssignmentDetailRead,
    AssignmentRead,
    AssignmentUpdate,
    FileAttachmentMetadata,
    StudentAssignmentFeedItem,
    SubmissionCreate,
    SubmissionGradeUpdate,
    SubmissionRead,
)
from app.services.assignment_service import (
    create_assignment_service,
    get_assignment_by_id_service,
    get_assignment_detail_with_stats,
    get_student_assignment_feed,
    grade_submission,
    process_submission,
    verify_parent_student_relationship,
    verify_teacher_assignment_ownership,
)

router = APIRouter(prefix="/assignments", tags=["Assignments & Evaluation Engine"])


# ==============================================================================
# 1. ASSIGNMENT MANAGEMENT (TEACHERS & ADMINS)
# ==============================================================================
@router.post(
    "",
    response_model=AssignmentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Homework Assignment (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def create_assignment(
    payload: AssignmentCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Creates a new homework assignment for an allocated classroom.
    Verifies that the teacher is authorized to teach this course offering.
    """
    return await create_assignment_service(
        db=db,
        teacher_assignment_id=payload.teacher_assignment_id,
        classroom_id=payload.classroom_id,
        academic_year_id=payload.academic_year_id,
        title=payload.title,
        description=payload.description,
        max_score=payload.max_score,
        due_datetime=payload.due_datetime,
        allow_late_submissions=payload.allow_late_submissions,
        attachment_files=[f.model_dump() for f in payload.attachment_files],
        is_published=payload.is_published,
        current_user=current_user,
    )


@router.get(
    "/classroom/{classroom_id}",
    response_model=List[AssignmentRead],
    summary="List Classroom Assignments (Authenticated Users)",
)
async def get_classroom_assignments(
    classroom_id: uuid.UUID,
    is_published: Optional[bool] = Query(None, description="Filter by published state"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieves all assignments for a target classroom.
    Students and parents can only see published assignments.
    """
    query = (
        select(Assignment)
        .options(
            joinedload(Assignment.classroom),
            joinedload(Assignment.teacher_assignment).joinedload(TeacherAssignment.subject),
            joinedload(Assignment.teacher_assignment).joinedload(TeacherAssignment.teacher).joinedload(TeacherProfile.user),
        )
        .where(
            Assignment.classroom_id == classroom_id,
            Assignment.is_deleted.is_(False),
        )
    )

    if current_user.role in (UserRole.STUDENT, UserRole.PARENT) or is_published is True:
        query = query.where(Assignment.is_published.is_(True))
    elif is_published is False:
        query = query.where(Assignment.is_published.is_(False))

    query = query.order_by(Assignment.due_datetime.desc())
    result = await db.execute(query)
    assignments = result.scalars().all()

    response_items = []
    for a in assignments:
        t_user = a.teacher_assignment.teacher.user if a.teacher_assignment and a.teacher_assignment.teacher else None
        teacher_name = t_user.full_name if t_user else "N/A"
        response_items.append(
            AssignmentRead(
                id=a.id,
                teacher_assignment_id=a.teacher_assignment_id,
                classroom_id=a.classroom_id,
                academic_year_id=a.academic_year_id,
                title=a.title,
                description=a.description,
                max_score=a.max_score,
                due_datetime=a.due_datetime,
                allow_late_submissions=a.allow_late_submissions,
                attachment_files=[FileAttachmentMetadata(**att) for att in a.attachment_files],
                is_published=a.is_published,
                created_at=a.created_at,
                updated_at=a.updated_at,
                subject_title=a.teacher_assignment.subject.title if a.teacher_assignment and a.teacher_assignment.subject else None,
                subject_code=a.teacher_assignment.subject.code if a.teacher_assignment and a.teacher_assignment.subject else None,
                teacher_name=teacher_name,
                classroom_name=a.classroom.name if a.classroom else None,
            )
        )
    return response_items


@router.get(
    "/{assignment_id}",
    response_model=AssignmentDetailRead,
    summary="Get Assignment Details with Aggregate Statistics",
)
async def get_assignment_detail(
    assignment_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns assignment details alongside aggregate submission, grading counts, and average score.
    """
    return await get_assignment_detail_with_stats(db, assignment_id)


@router.patch(
    "/{assignment_id}",
    response_model=AssignmentRead,
    summary="Update Assignment (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def update_assignment(
    assignment_id: uuid.UUID,
    payload: AssignmentUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """Updates homework assignment metadata after checking teacher allocation ownership."""
    query = (
        select(Assignment)
        .options(joinedload(Assignment.teacher_assignment))
        .where(Assignment.id == assignment_id, Assignment.is_deleted.is_(False))
    )
    res = await db.execute(query)
    assignment = res.scalar_one_or_none()

    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found.")

    if current_user.role != UserRole.ADMIN:
        teacher_profile = current_user.teacher_profile
        if not teacher_profile or assignment.teacher_assignment.teacher_id != teacher_profile.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: You are not the assigned instructor for this assignment.",
            )

    update_data = payload.model_dump(exclude_unset=True)
    if "attachment_files" in update_data and update_data["attachment_files"] is not None:
        assignment.attachment_files = [f for f in update_data["attachment_files"]]
        del update_data["attachment_files"]

    for field, value in update_data.items():
        setattr(assignment, field, value)

    await db.commit()
    await db.refresh(assignment)

    return await get_assignment_by_id_service(db, assignment.id)


@router.delete(
    "/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Soft-Delete Assignment (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def delete_assignment(
    assignment_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft deletes an assignment and preserves student audit trails."""
    query = (
        select(Assignment)
        .options(joinedload(Assignment.teacher_assignment))
        .where(Assignment.id == assignment_id, Assignment.is_deleted.is_(False))
    )
    res = await db.execute(query)
    assignment = res.scalar_one_or_none()

    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found.")

    if current_user.role != UserRole.ADMIN:
        teacher_profile = current_user.teacher_profile
        if not teacher_profile or assignment.teacher_assignment.teacher_id != teacher_profile.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: You are not authorized to delete this assignment.",
            )

    assignment.soft_delete()
    await db.commit()
    return None


# ==============================================================================
# 2. SUBMISSION ROSTER & GRADING (TEACHERS & ADMINS)
# ==============================================================================
@router.get(
    "/{assignment_id}/submissions",
    response_model=List[SubmissionRead],
    summary="List Submissions for Assignment (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def get_assignment_submissions(
    assignment_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieves all submissions received for an assignment, with student identity details and evaluation scores.
    """
    # Verify assignment exists and user has authorization
    query_a = (
        select(Assignment)
        .options(joinedload(Assignment.teacher_assignment))
        .where(Assignment.id == assignment_id, Assignment.is_deleted.is_(False))
    )
    res_a = await db.execute(query_a)
    assignment = res_a.scalar_one_or_none()

    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found.")

    if current_user.role != UserRole.ADMIN:
        teacher_profile = current_user.teacher_profile
        if not teacher_profile or assignment.teacher_assignment.teacher_id != teacher_profile.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: You are not authorized to view submissions for this course.",
            )

    query_s = (
        select(AssignmentSubmission)
        .options(
            joinedload(AssignmentSubmission.student).joinedload(StudentProfile.user),
            joinedload(AssignmentSubmission.graded_by_teacher).joinedload(TeacherProfile.user),
        )
        .where(
            AssignmentSubmission.assignment_id == assignment_id,
            AssignmentSubmission.is_deleted.is_(False),
        )
        .order_by(AssignmentSubmission.submission_datetime.asc())
    )
    result_s = await db.execute(query_s)
    submissions = result_s.scalars().all()

    response_items = []
    for sub in submissions:
        student_brief = None
        if sub.student and sub.student.user:
            student_brief = {
                "student_id": sub.student.id,
                "user_id": sub.student.user.id,
                "student_number": sub.student.student_number,
                "full_name": sub.student.user.full_name,
                "national_code": sub.student.user.national_code,
            }

        teacher_name = None
        if sub.graded_by_teacher and sub.graded_by_teacher.user:
            teacher_name = sub.graded_by_teacher.user.full_name

        response_items.append(
            SubmissionRead(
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
        )
    return response_items


@router.post(
    "/{assignment_id}/submissions/{submission_id}/grade",
    response_model=SubmissionRead,
    summary="Grade & Review Student Submission (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def grade_student_submission(
    assignment_id: uuid.UUID,
    submission_id: uuid.UUID,
    payload: SubmissionGradeUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Evaluates a student submission, recording score (0 <= score <= max_score) and feedback.
    Enforces course ownership and sets status to GRADED.
    """
    is_admin = current_user.role == UserRole.ADMIN
    teacher_id = current_user.teacher_profile.id if current_user.teacher_profile else uuid.uuid4()

    return await grade_submission(
        db=db,
        submission_id=submission_id,
        grading_teacher_id=teacher_id,
        score=payload.score,
        teacher_feedback=payload.teacher_feedback,
        is_admin=is_admin,
    )


# ==============================================================================
# 3. STUDENT SUBMISSION & WORKFLOW (STUDENTS)
# ==============================================================================
@router.post(
    "/{assignment_id}/submit",
    response_model=SubmissionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Submit Homework Assignment (Student)",
    dependencies=[Depends(require_student)],
)
async def submit_assignment(
    assignment_id: uuid.UUID,
    payload: SubmissionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Submits homework work with optional text and multi-file attachment metadata.
    Enforces active classroom enrollment, deadline rules, and anti-tamper constraints.
    """
    student_profile = current_user.student_profile
    if not student_profile:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student profile not found for this authenticated user.",
        )

    return await process_submission(
        db=db,
        assignment_id=assignment_id,
        student_id=student_profile.id,
        content_text=payload.content_text,
        attachment_files=[f.model_dump() for f in payload.attachment_files],
    )


# ==============================================================================
# 4. PERSONALIZED ASSIGNMENT FEEDS (STUDENTS & PARENTS)
# ==============================================================================
@router.get(
    "/my-feed",
    response_model=List[StudentAssignmentFeedItem],
    summary="Get My Assignment Feed (Student Only)",
    dependencies=[Depends(require_student)],
)
async def get_my_assignment_feed(
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Optional academic year filter"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Provides the logged-in student with a merged list of all classroom assignments,
    indicating status (PENDING, SUBMITTED, LATE, GRADED, MISSED) and received grades.
    """
    student_profile = current_user.student_profile
    if not student_profile:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student profile not found for this authenticated user.",
        )

    return await get_student_assignment_feed(
        db=db,
        student_id=student_profile.id,
        academic_year_id=academic_year_id,
    )


@router.get(
    "/child/{child_id}/feed",
    response_model=List[StudentAssignmentFeedItem],
    summary="Get Child Assignment Feed (Parent / Legal Guardian Only)",
)
async def get_child_assignment_feed(
    child_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Optional academic year filter"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Provides parents with their child's assignment feed.
    Enforces strict zero-trust legal custody validation via ParentStudentRelation.
    """
    if current_user.role != UserRole.PARENT and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only parents or administrators can query child assignment feeds.",
        )

    if current_user.role == UserRole.PARENT:
        # Enforce verified custody relationship
        await verify_parent_student_relationship(
            db=db,
            parent_user_id=current_user.id,
            student_id=child_id,
        )

    return await get_student_assignment_feed(
        db=db,
        student_id=child_id,
        academic_year_id=academic_year_id,
    )
