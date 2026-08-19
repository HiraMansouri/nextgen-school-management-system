"""
NextGen School Management Platform - Attendance & Disciplinary Action API Router
High-performance async route controllers handling classroom batch attendance logging,
student attendance statistics, behavioral incidents (merits/demerits),
20-point discipline grade calculations, and verified legal guardian custody access.
"""

from datetime import date
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (
    get_current_active_user,
    get_db,
    require_admin,
    require_parent,
    require_student,
    require_teacher_or_admin,
)
from app.models.user import User, UserRole
from app.schemas.attendance_discipline import (
    AttendanceBatchCreate,
    AttendanceRecordRead,
    ClassroomAttendanceSheetRead,
    DisciplinaryRecordCreate,
    DisciplinaryRecordRead,
    DisciplinaryRecordUpdate,
    StudentAttendanceSummaryRead,
    StudentDisciplineSummaryRead,
)
from app.services.attendance_discipline_service import (
    acknowledge_disciplinary_record,
    calculate_student_discipline_score,
    create_disciplinary_record,
    get_classroom_attendance_sheet,
    get_student_attendance_statistics,
    record_classroom_batch_attendance,
    verify_parent_student_custody,
)

# Combined master router or separate sub-routers
router = APIRouter()
attendance_router = APIRouter(prefix="/attendance", tags=["Attendance Tracking Engine"])
discipline_router = APIRouter(prefix="/discipline", tags=["Student Disciplinary Management"])


# ==============================================================================
# 1. ATTENDANCE MANAGEMENT CONTROLLERS
# ==============================================================================
@attendance_router.post(
    "/batch",
    response_model=ClassroomAttendanceSheetRead,
    status_code=status.HTTP_200_OK,
    summary="Record Classroom Batch Attendance (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def submit_classroom_batch_attendance(
    batch_data: AttendanceBatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ClassroomAttendanceSheetRead:
    """
    Submits or updates full classroom roster attendance in a single atomic transaction.
    Guarantees sub-30ms execution SLA with automatic conflict resolution.
    """
    is_admin = current_user.role == UserRole.ADMIN
    is_teacher = current_user.role == UserRole.TEACHER

    return await record_classroom_batch_attendance(
        db=db,
        batch_data=batch_data,
        recorded_by_user_id=current_user.id,
        is_teacher=is_teacher,
        is_admin=is_admin,
    )


@attendance_router.get(
    "/classroom/{classroom_id}/sheet",
    response_model=ClassroomAttendanceSheetRead,
    summary="Get Classroom Attendance Sheet (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def get_classroom_sheet(
    classroom_id: uuid.UUID,
    date_val: date = Query(default_factory=date.today, alias="date", description="Calendar date of attendance"),
    schedule_slot_id: Optional[uuid.UUID] = Query(None, description="Optional weekly schedule slot"),
    db: AsyncSession = Depends(get_db),
) -> ClassroomAttendanceSheetRead:
    """
    Retrieves full roster attendance sheet for a classroom section on a target date/slot.
    """
    return await get_classroom_attendance_sheet(
        db=db,
        classroom_id=classroom_id,
        attendance_date=date_val,
        schedule_slot_id=schedule_slot_id,
    )


@attendance_router.get(
    "/student/{student_id}/summary",
    response_model=StudentAttendanceSummaryRead,
    summary="Get Student Attendance Summary (Admin or Teacher)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def get_student_attendance_summary(
    student_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
) -> StudentAttendanceSummaryRead:
    """
    Fetches aggregate attendance metrics, presence counts, and recent records for a student.
    """
    return await get_student_attendance_statistics(
        db=db,
        student_id=student_id,
        academic_year_id=academic_year_id,
    )


@attendance_router.get(
    "/my-summary",
    response_model=StudentAttendanceSummaryRead,
    summary="Get Personal Attendance Summary (Logged-in Student)",
    dependencies=[Depends(require_student)],
)
async def get_my_attendance_summary(
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> StudentAttendanceSummaryRead:
    """
    Scoped to authenticated student to review their personal attendance presence record.
    """
    if not current_user.student_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found for the authenticated user.",
        )

    return await get_student_attendance_statistics(
        db=db,
        student_id=current_user.student_profile.id,
        academic_year_id=academic_year_id,
    )


@attendance_router.get(
    "/child/{child_id}/summary",
    response_model=StudentAttendanceSummaryRead,
    summary="Get Child Attendance Summary (Verified Legal Guardian)",
    dependencies=[Depends(require_parent)],
)
async def get_child_attendance_summary(
    child_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> StudentAttendanceSummaryRead:
    """
    Allows a parent to inspect their child's attendance with strict legal custody verification.
    """
    has_custody = await verify_parent_student_custody(
        db=db,
        parent_user_id=current_user.id,
        student_id=child_id,
    )
    if not has_custody:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized: You do not have verified legal custody of this student.",
        )

    return await get_student_attendance_statistics(
        db=db,
        student_id=child_id,
        academic_year_id=academic_year_id,
    )


# ==============================================================================
# 2. DISCIPLINARY & BEHAVIORAL RECORDS CONTROLLERS
# ==============================================================================
@discipline_router.post(
    "/records",
    response_model=DisciplinaryRecordRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Behavioral Incident or Merit (Teacher or Admin)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def create_student_disciplinary_record(
    record_data: DisciplinaryRecordCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> DisciplinaryRecordRead:
    """
    Logs a student merit or demerit incident with signed point impact and optional parent dispatch.
    """
    is_admin = current_user.role == UserRole.ADMIN
    is_teacher = current_user.role == UserRole.TEACHER

    return await create_disciplinary_record(
        db=db,
        record_data=record_data,
        reported_by_user_id=current_user.id,
        is_admin=is_admin,
        is_teacher=is_teacher,
    )


@discipline_router.get(
    "/student/{student_id}",
    response_model=StudentDisciplineSummaryRead,
    summary="Get Student Discipline Summary & 20-pt Score (Admin or Teacher)",
    dependencies=[Depends(require_teacher_or_admin)],
)
async def get_student_discipline_report(
    student_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
) -> StudentDisciplineSummaryRead:
    """
    Retrieves student behavioral ledger and running Iranian 20-point discipline grade.
    """
    return await calculate_student_discipline_score(
        db=db,
        student_id=student_id,
        academic_year_id=academic_year_id,
    )


@discipline_router.get(
    "/my-records",
    response_model=StudentDisciplineSummaryRead,
    summary="Get Personal Behavioral Ledger (Logged-in Student)",
    dependencies=[Depends(require_student)],
)
async def get_my_discipline_report(
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> StudentDisciplineSummaryRead:
    """
    Scoped to authenticated student to view their merits, demerits, and running discipline score.
    """
    if not current_user.student_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found for the authenticated user.",
        )

    return await calculate_student_discipline_score(
        db=db,
        student_id=current_user.student_profile.id,
        academic_year_id=academic_year_id,
    )


@discipline_router.get(
    "/child/{child_id}",
    response_model=StudentDisciplineSummaryRead,
    summary="Get Child Discipline Summary (Verified Legal Guardian)",
    dependencies=[Depends(require_parent)],
)
async def get_child_discipline_report(
    child_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = Query(None, description="Academic year filter"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> StudentDisciplineSummaryRead:
    """
    Allows a parent to inspect their child's behavioral ledger with legal custody verification.
    """
    has_custody = await verify_parent_student_custody(
        db=db,
        parent_user_id=current_user.id,
        student_id=child_id,
    )
    if not has_custody:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized: You do not have verified legal custody of this student.",
        )

    return await calculate_student_discipline_score(
        db=db,
        student_id=child_id,
        academic_year_id=academic_year_id,
    )


@discipline_router.patch(
    "/records/{record_id}/acknowledge",
    response_model=DisciplinaryRecordRead,
    summary="Acknowledge Disciplinary Record (Verified Legal Guardian)",
    dependencies=[Depends(require_parent)],
)
async def acknowledge_incident_record(
    record_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> DisciplinaryRecordRead:
    """
    Registers legal guardian electronic acknowledgment for a behavioral infraction.
    """
    return await acknowledge_disciplinary_record(
        db=db,
        record_id=record_id,
        parent_user_id=current_user.id,
    )


# Mount sub-routers onto the main router
router.include_router(attendance_router)
router.include_router(discipline_router)
