"""
NextGen School Management Platform - Online Assessment, Continuous Gradebook & Karnameh Endpoints
FastAPI v1 routing layer with strict OWASP ASVS Level 2 role authorization, anti-cheating data isolation,
and Iranian 20-point report card generation.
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
    require_parent,
    require_student,
    require_teacher_or_admin,
)
from app.models.assessment import ReportCardTerm
from app.models.user import ParentProfile, StudentProfile, User, UserRole
from app.schemas.assessment import (
    ComprehensiveReportCardRead,
    ContinuousGradeBatchCreate,
    ContinuousGradeRead,
    ExamCreate,
    ExamManualGradingPayload,
    ExamRead,
    ExamStudentDetailRead,
    ExamSubmissionRead,
    ExamSubmitPayload,
    ExamTeacherDetailRead,
    ReportCardGenerateRequest,
)
from app.services.assessment_service import (
    calculate_and_generate_report_cards_for_classroom,
    create_exam,
    get_classroom_exams,
    get_exam_student_view,
    get_student_report_card,
    grade_descriptive_answers,
    record_continuous_grades_batch,
    start_exam_attempt,
    submit_and_auto_grade_exam,
)
from app.services.attendance_discipline_service import verify_parent_student_custody

router = APIRouter()


# ==============================================================================
# 1. ONLINE EXAMINATIONS & QUESTION BANK
# ==============================================================================
@router.post(
    "/exams",
    response_model=ExamTeacherDetailRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create an online exam with optional questions",
)
async def create_online_exam_endpoint(
    exam_in: ExamCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_teacher_or_admin),
) -> ExamTeacherDetailRead:
    """
    Creates a new examination record with embedded question bank items.
    Teachers are restricted to their assigned courses; Admins hold global scope.
    """
    return await create_exam(db, exam_in, current_user)


@router.get(
    "/exams/classroom/{classroom_id}",
    response_model=List[ExamRead],
    summary="List all examinations for a classroom",
)
async def list_classroom_exams_endpoint(
    classroom_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[ExamRead]:
    """
    Lists exams scheduled for a classroom with aggregated submission counts and active flags.
    """
    return await get_classroom_exams(db, classroom_id, academic_year_id, current_user)


@router.get(
    "/exams/{exam_id}/student-view",
    response_model=ExamStudentDetailRead,
    summary="Student exam taking view with hidden answer keys",
)
async def get_student_exam_view_endpoint(
    exam_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_student),
) -> ExamStudentDetailRead:
    """
    ANTI-CHEAT SECURE VIEW: Strips correct choices and sample answers to prevent answer sniffing.
    """
    return await get_exam_student_view(db, exam_id, current_user.id)


@router.post(
    "/exams/{exam_id}/start",
    response_model=ExamSubmissionRead,
    summary="Start a timed examination attempt session",
)
async def start_exam_session_endpoint(
    exam_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_student),
) -> ExamSubmissionRead:
    """
    Initializes a timed exam attempt session and validates exam window constraints.
    """
    return await start_exam_attempt(db, exam_id, current_user.id)


@router.post(
    "/exams/{exam_id}/submit",
    response_model=ExamSubmissionRead,
    summary="Submit answers with instant multiple-choice auto-grading",
)
async def submit_exam_answers_endpoint(
    exam_id: uuid.UUID,
    payload: ExamSubmitPayload,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_student),
) -> ExamSubmissionRead:
    """
    Submits student responses, performs instant multiple-choice auto-grading,
    and locks the examination attempt.
    """
    return await submit_and_auto_grade_exam(db, exam_id, payload, current_user.id)


@router.post(
    "/submissions/{submission_id}/grade",
    response_model=ExamSubmissionRead,
    summary="Teacher manual grading of descriptive questions",
)
async def manual_grade_submission_endpoint(
    submission_id: uuid.UUID,
    payload: ExamManualGradingPayload,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_teacher_or_admin),
) -> ExamSubmissionRead:
    """
    Manual evaluation of descriptive question answers with teacher feedback.
    """
    return await grade_descriptive_answers(db, submission_id, payload, current_user)


# ==============================================================================
# 2. CONTINUOUS GRADEBOOK (DAILY 0.00 - 20.00 SCALE)
# ==============================================================================
@router.post(
    "/grades/continuous/batch",
    response_model=List[ContinuousGradeRead],
    status_code=status.HTTP_201_CREATED,
    summary="Batch record daily continuous marks for a classroom",
)
async def batch_record_continuous_grades_endpoint(
    batch_in: ContinuousGradeBatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_teacher_or_admin),
) -> List[ContinuousGradeRead]:
    """
    Batch records continuous grades on a 0.00-20.00 scale for a classroom roster.
    """
    return await record_continuous_grades_batch(db, batch_in, current_user)


# ==============================================================================
# 3. OFFICIAL IRANIAN REPORT CARD (KARNAMEH)
# ==============================================================================
@router.post(
    "/report-cards/generate",
    response_model=List[ComprehensiveReportCardRead],
    summary="Compute and issue official weighted report cards for a classroom",
)
async def generate_classroom_report_cards_endpoint(
    gen_req: ReportCardGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> List[ComprehensiveReportCardRead]:
    """
    Computes official Iranian report cards (Karnameh):
    - Weighted GPA = sum(score * units) / sum(units)
    - 20-point discipline grade calculation
    - Class rank calculation
    - Official lock mechanism
    """
    return await calculate_and_generate_report_cards_for_classroom(db, gen_req, current_user)


@router.get(
    "/report-cards/student/{student_id}",
    response_model=ComprehensiveReportCardRead,
    summary="Get official report card by student profile ID",
)
async def get_student_report_card_endpoint(
    student_id: uuid.UUID,
    term: ReportCardTerm = Query(default=ReportCardTerm.TERM_1),
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_teacher_or_admin),
) -> ComprehensiveReportCardRead:
    """
    Retrieves the complete official Iranian Report Card (Karnameh) for a specific student.
    """
    return await get_student_report_card(db, student_id, term, academic_year_id)


@router.get(
    "/report-cards/my-report-card",
    response_model=ComprehensiveReportCardRead,
    summary="Student portal: Get current user's official report card",
)
async def get_my_report_card_endpoint(
    term: ReportCardTerm = Query(default=ReportCardTerm.TERM_1),
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_student),
) -> ComprehensiveReportCardRead:
    """
    Student self-service endpoint for viewing their issued report card.
    """
    sp_stmt = select(StudentProfile).where(
        StudentProfile.user_id == current_user.id,
        StudentProfile.is_deleted == False,
    )
    res_sp = await db.execute(sp_stmt)
    student = res_sp.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    return await get_student_report_card(db, student.id, term, academic_year_id)


@router.get(
    "/report-cards/child/{child_id}",
    response_model=ComprehensiveReportCardRead,
    summary="Parent portal: Get verified child's official report card",
)
async def get_child_report_card_endpoint(
    child_id: uuid.UUID,
    term: ReportCardTerm = Query(default=ReportCardTerm.TERM_1),
    academic_year_id: Optional[uuid.UUID] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_parent),
) -> ComprehensiveReportCardRead:
    """
    Parent portal endpoint guarded by ParentStudentRelation legal custody verification.
    """
    pp_stmt = select(ParentProfile).where(
        ParentProfile.user_id == current_user.id,
        ParentProfile.is_deleted == False,
    )
    res_pp = await db.execute(pp_stmt)
    parent = res_pp.scalar_one_or_none()
    if not parent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent profile not found.")

    # Guard: Legal Custody Verification
    has_custody = await verify_parent_student_custody(db, parent.id, child_id)
    if not has_custody:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: No verified parental custody relation found with this student.",
        )

    return await get_student_report_card(db, child_id, term, academic_year_id)
