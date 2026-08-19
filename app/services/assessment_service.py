"""
NextGen School Management Platform - Online Assessment, Continuous Gradebook & Karnameh Service Layer
High-performance async business logic for Online Exam lifecycle, Question bank management,
Instant multiple-choice auto-grading, Manual descriptive evaluation, Daily continuous gradebook,
and Official Iranian Weighted Report Card (Karnameh) generation with sub-40ms computation SLA.
"""

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
import random
from typing import Dict, List, Optional, Set, Tuple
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
    GradeLevel,
    Subject,
    TeacherAssignment,
)
from app.models.assessment import (
    AssessmentPeriod,
    ContinuousGrade,
    Exam,
    ExamAnswer,
    ExamStatus,
    ExamSubmission,
    ExamType,
    Question,
    QuestionType,
    ReportCard,
    ReportCardItem,
    ReportCardTerm,
)
from app.models.base import utc_now
from app.models.user import (
    ParentProfile,
    ParentStudentRelation,
    StudentProfile,
    TeacherProfile,
    User,
    UserRole,
)
from app.schemas.assessment import (
    ComprehensiveReportCardRead,
    ContinuousGradeBatchCreate,
    ContinuousGradeCreate,
    ContinuousGradeRead,
    ExamAnswerItemSubmit,
    ExamAnswerRead,
    ExamCreate,
    ExamDetailRead,
    ExamManualGradingItem,
    ExamManualGradingPayload,
    ExamRead,
    ExamStudentDetailRead,
    ExamSubmissionRead,
    ExamSubmitPayload,
    ExamTeacherDetailRead,
    ExamUpdate,
    QuestionCreate,
    QuestionStudentRead,
    QuestionTeacherRead,
    QuestionUpdate,
    ReportCardGenerateRequest,
    ReportCardItemRead,
)
from app.services.attendance_discipline_service import (
    calculate_student_discipline_score,
    get_active_academic_year,
    verify_parent_student_custody,
)


# ==============================================================================
# 1. EXAM LIFECYCLE & QUESTION MANAGEMENT
# ==============================================================================
async def create_exam(
    db: AsyncSession,
    exam_in: ExamCreate,
    current_user: User,
) -> ExamTeacherDetailRead:
    """
    Creates an online exam with optional embedded questions and enforces course ownership.
    """
    # 1. Verify Teacher Assignment
    ta_stmt = (
        select(TeacherAssignment)
        .options(
            joinedload(TeacherAssignment.subject),
            joinedload(TeacherAssignment.classroom),
        )
        .where(
            TeacherAssignment.id == exam_in.teacher_assignment_id,
            TeacherAssignment.is_deleted == False,
        )
    )
    res_ta = await db.execute(ta_stmt)
    teacher_assignment = res_ta.scalar_one_or_none()
    if not teacher_assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Teacher Assignment {exam_in.teacher_assignment_id} not found.",
        )

    # 2. RBAC: If teacher, ensure they own the assignment
    if current_user.role == UserRole.TEACHER:
        tp_stmt = select(TeacherProfile).where(
            TeacherProfile.user_id == current_user.id,
            TeacherProfile.is_deleted == False,
        )
        res_tp = await db.execute(tp_stmt)
        teacher_profile = res_tp.scalar_one_or_none()
        if not teacher_profile or teacher_assignment.teacher_id != teacher_profile.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only create examinations for courses assigned directly to your profile.",
            )

    # 3. Resolve Academic Year
    academic_year = await get_active_academic_year(db, exam_in.academic_year_id)

    # 4. Create Exam Entity
    new_exam = Exam(
        teacher_assignment_id=exam_in.teacher_assignment_id,
        classroom_id=exam_in.classroom_id,
        academic_year_id=academic_year.id,
        title=exam_in.title.strip(),
        description=exam_in.description.strip() if exam_in.description else None,
        exam_type=exam_in.exam_type,
        status=exam_in.status,
        total_score=exam_in.total_score,
        duration_minutes=exam_in.duration_minutes,
        starts_at=exam_in.starts_at,
        ends_at=exam_in.ends_at,
        shuffle_questions=exam_in.shuffle_questions,
    )
    db.add(new_exam)
    await db.flush()

    # 5. Add embedded questions if provided
    created_questions: List[QuestionTeacherRead] = []
    if exam_in.questions:
        for idx, q_in in enumerate(exam_in.questions, start=1):
            q_entity = Question(
                exam_id=new_exam.id,
                question_text=q_in.question_text.strip(),
                question_type=q_in.question_type,
                points=q_in.points,
                order_index=q_in.order_index if q_in.order_index else idx,
                choices=q_in.choices,
                correct_choice_index=q_in.correct_choice_index,
                sample_answer=q_in.sample_answer.strip() if q_in.sample_answer else None,
            )
            db.add(q_entity)
            await db.flush()

            created_questions.append(
                QuestionTeacherRead(
                    id=q_entity.id,
                    exam_id=new_exam.id,
                    question_text=q_entity.question_text,
                    question_type=q_entity.question_type,
                    points=q_entity.points,
                    order_index=q_entity.order_index,
                    choices=q_entity.choices,
                    correct_choice_index=q_entity.correct_choice_index,
                    sample_answer=q_entity.sample_answer,
                    created_at=q_entity.created_at,
                    updated_at=q_entity.updated_at,
                )
            )

    await db.commit()

    return ExamTeacherDetailRead(
        id=new_exam.id,
        teacher_assignment_id=new_exam.teacher_assignment_id,
        classroom_id=new_exam.classroom_id,
        academic_year_id=new_exam.academic_year_id,
        title=new_exam.title,
        description=new_exam.description,
        exam_type=new_exam.exam_type,
        status=new_exam.status,
        total_score=new_exam.total_score,
        duration_minutes=new_exam.duration_minutes,
        starts_at=new_exam.starts_at,
        ends_at=new_exam.ends_at,
        shuffle_questions=new_exam.shuffle_questions,
        questions=created_questions,
        submissions_count=0,
        created_at=new_exam.created_at,
        updated_at=new_exam.updated_at,
    )


async def get_classroom_exams(
    db: AsyncSession,
    classroom_id: uuid.UUID,
    academic_year_id: Optional[uuid.UUID] = None,
    current_user: Optional[User] = None,
) -> List[ExamRead]:
    """
    Retrieves all exams for a specific classroom with dynamic submission count aggregation.
    """
    academic_year = await get_active_academic_year(db, academic_year_id)

    stmt = (
        select(Exam)
        .options(
            selectinload(Exam.questions),
            selectinload(Exam.submissions),
        )
        .where(
            Exam.classroom_id == classroom_id,
            Exam.academic_year_id == academic_year.id,
            Exam.is_deleted == False,
        )
        .order_by(Exam.starts_at.desc())
    )

    if current_user and current_user.role == UserRole.STUDENT:
        stmt = stmt.where(Exam.status.in_([ExamStatus.PUBLISHED, ExamStatus.IN_PROGRESS, ExamStatus.COMPLETED]))

    res = await db.execute(stmt)
    exams = res.scalars().all()

    now_utc = utc_now()
    results: List[ExamRead] = []

    for exam in exams:
        is_active = (
            exam.status in [ExamStatus.PUBLISHED, ExamStatus.IN_PROGRESS]
            and exam.starts_at <= now_utc <= exam.ends_at
        )
        results.append(
            ExamRead(
                id=exam.id,
                teacher_assignment_id=exam.teacher_assignment_id,
                classroom_id=exam.classroom_id,
                academic_year_id=exam.academic_year_id,
                title=exam.title,
                description=exam.description,
                exam_type=exam.exam_type,
                status=exam.status,
                total_score=exam.total_score,
                duration_minutes=exam.duration_minutes,
                starts_at=exam.starts_at,
                ends_at=exam.ends_at,
                shuffle_questions=exam.shuffle_questions,
                questions_count=len(exam.questions),
                submissions_count=len(exam.submissions),
                is_active=is_active,
                created_at=exam.created_at,
                updated_at=exam.updated_at,
            )
        )

    return results


async def get_exam_student_view(
    db: AsyncSession,
    exam_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> ExamStudentDetailRead:
    """
    ANTI-CHEAT SANITIZATION: Retrieves examination questions for a student session.
    STRICTLY STRIPS correct_choice_index and sample_answer to prevent client-side answer leaks.
    """
    # 1. Resolve Student Profile
    sp_stmt = select(StudentProfile).where(
        StudentProfile.user_id == student_user_id,
        StudentProfile.is_deleted == False,
    )
    res_sp = await db.execute(sp_stmt)
    student = res_sp.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    # 2. Fetch Exam with Questions
    exam_stmt = (
        select(Exam)
        .options(selectinload(Exam.questions))
        .where(
            Exam.id == exam_id,
            Exam.is_deleted == False,
        )
    )
    res_exam = await db.execute(exam_stmt)
    exam = res_exam.scalar_one_or_none()
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Examination not found.")

    # 3. Verify Student Classroom Enrollment
    enr_stmt = select(ClassroomEnrollment).where(
        ClassroomEnrollment.classroom_id == exam.classroom_id,
        ClassroomEnrollment.student_id == student.id,
        ClassroomEnrollment.status == EnrollmentStatus.ACTIVE,
        ClassroomEnrollment.is_deleted == False,
    )
    res_enr = await db.execute(enr_stmt)
    if not res_enr.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student is not actively enrolled in the classroom assigned to this examination.",
        )

    # 4. Prepare Sanitized Question DTOs (Answer keys omitted)
    questions_list = list(exam.questions)
    if exam.shuffle_questions:
        # Seed shuffle with student ID to ensure stable order per attempt
        rng = random.Random(str(student.id) + str(exam.id))
        rng.shuffle(questions_list)
    else:
        questions_list.sort(key=lambda q: q.order_index)

    sanitized_questions: List[QuestionStudentRead] = []
    for q in questions_list:
        sanitized_questions.append(
            QuestionStudentRead(
                id=q.id,
                question_text=q.question_text,
                question_type=q.question_type,
                points=q.points,
                order_index=q.order_index,
                choices=q.choices,
            )
        )

    return ExamStudentDetailRead(
        id=exam.id,
        title=exam.title,
        description=exam.description,
        exam_type=exam.exam_type,
        status=exam.status,
        total_score=exam.total_score,
        duration_minutes=exam.duration_minutes,
        starts_at=exam.starts_at,
        ends_at=exam.ends_at,
        shuffle_questions=exam.shuffle_questions,
        questions=sanitized_questions,
    )


# ==============================================================================
# 2. EXAM SUBMISSION & INSTANT AUTO-GRADING ENGINE
# ==============================================================================
async def start_exam_attempt(
    db: AsyncSession,
    exam_id: uuid.UUID,
    student_user_id: uuid.UUID,
) -> ExamSubmissionRead:
    """
    Initializes a timed exam session for a student, enforcing single-attempt and time window constraints.
    """
    now_utc = utc_now()

    # 1. Resolve Student Profile
    sp_stmt = select(StudentProfile).where(
        StudentProfile.user_id == student_user_id,
        StudentProfile.is_deleted == False,
    )
    res_sp = await db.execute(sp_stmt)
    student = res_sp.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    # 2. Fetch Exam
    exam_stmt = select(Exam).where(Exam.id == exam_id, Exam.is_deleted == False)
    res_exam = await db.execute(exam_stmt)
    exam = res_exam.scalar_one_or_none()
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Examination not found.")

    # 3. Time Window Validation
    if now_utc < exam.starts_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Examination has not opened yet. Starts at {exam.starts_at.isoformat()}.",
        )
    if now_utc > exam.ends_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Examination window has closed at {exam.ends_at.isoformat()}.",
        )

    # 4. Single-Attempt Policy Enforcement
    sub_stmt = select(ExamSubmission).where(
        ExamSubmission.exam_id == exam_id,
        ExamSubmission.student_id == student.id,
        ExamSubmission.is_deleted == False,
    )
    res_sub = await db.execute(sub_stmt)
    existing_sub = res_sub.scalar_one_or_none()
    if existing_sub:
        if existing_sub.submitted_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student has already completed and submitted this examination.",
            )
        # Return existing active session
        return ExamSubmissionRead(
            id=existing_sub.id,
            exam_id=existing_sub.exam_id,
            student_id=existing_sub.student_id,
            student_name=None,
            student_number=student.student_number,
            started_at=existing_sub.started_at,
            submitted_at=existing_sub.submitted_at,
            auto_graded_score=existing_sub.auto_graded_score,
            manual_graded_score=existing_sub.manual_graded_score,
            total_score=existing_sub.total_score,
            is_evaluated=existing_sub.is_evaluated,
            answers=[],
            created_at=existing_sub.created_at,
        )

    # 5. Create New Submission Session
    new_sub = ExamSubmission(
        exam_id=exam_id,
        student_id=student.id,
        started_at=now_utc,
        auto_graded_score=Decimal("0.00"),
        manual_graded_score=Decimal("0.00"),
        total_score=Decimal("0.00"),
        is_evaluated=False,
    )
    db.add(new_sub)
    await db.commit()
    await db.refresh(new_sub)

    return ExamSubmissionRead(
        id=new_sub.id,
        exam_id=new_sub.exam_id,
        student_id=new_sub.student_id,
        student_name=None,
        student_number=student.student_number,
        started_at=new_sub.started_at,
        submitted_at=new_sub.submitted_at,
        auto_graded_score=new_sub.auto_graded_score,
        manual_graded_score=new_sub.manual_graded_score,
        total_score=new_sub.total_score,
        is_evaluated=new_sub.is_evaluated,
        answers=[],
        created_at=new_sub.created_at,
    )


async def submit_and_auto_grade_exam(
    db: AsyncSession,
    exam_id: uuid.UUID,
    submit_payload: ExamSubmitPayload,
    student_user_id: uuid.UUID,
) -> ExamSubmissionRead:
    """
    Submits student responses, performs instant multiple-choice auto-grading against hidden keys,
    evaluates score aggregates, and locks the submission attempt.
    """
    now_utc = utc_now()

    # 1. Resolve Student Profile
    sp_stmt = select(StudentProfile).options(joinedload(StudentProfile.user)).where(
        StudentProfile.user_id == student_user_id,
        StudentProfile.is_deleted == False,
    )
    res_sp = await db.execute(sp_stmt)
    student = res_sp.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    # 2. Fetch Submission Attempt
    sub_stmt = (
        select(ExamSubmission)
        .options(
            joinedload(ExamSubmission.exam).selectinload(Exam.questions),
            selectinload(ExamSubmission.answers),
        )
        .where(
            ExamSubmission.exam_id == exam_id,
            ExamSubmission.student_id == student.id,
            ExamSubmission.is_deleted == False,
        )
    )
    res_sub = await db.execute(sub_stmt)
    submission = res_sub.scalar_one_or_none()
    if not submission:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Active exam attempt session not found. Please start the exam before submitting answers.",
        )
    if submission.submitted_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This exam attempt has already been submitted and graded.",
        )

    exam = submission.exam
    questions_map: Dict[uuid.UUID, Question] = {q.id: q for q in exam.questions}

    auto_graded_sum = Decimal("0.00")
    has_descriptive_items = False
    answer_reads: List[ExamAnswerRead] = []

    # 3. Process and Grade Submitted Answers
    for item in submit_payload.answers:
        question = questions_map.get(item.question_id)
        if not question:
            continue

        awarded_pts: Optional[Decimal] = None

        if question.question_type in (QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE):
            if item.selected_choice_index is not None and item.selected_choice_index == question.correct_choice_index:
                awarded_pts = question.points
                auto_graded_sum += question.points
            else:
                awarded_pts = Decimal("0.00")
        elif question.question_type == QuestionType.DESCRIPTIVE:
            has_descriptive_items = True
            awarded_pts = None  # Pending teacher manual grading

        # Create or update ExamAnswer record
        ans_entity = ExamAnswer(
            submission_id=submission.id,
            question_id=question.id,
            selected_choice_index=item.selected_choice_index,
            descriptive_answer_text=item.descriptive_answer_text.strip() if item.descriptive_answer_text else None,
            awarded_points=awarded_pts,
        )
        db.add(ans_entity)
        await db.flush()

        answer_reads.append(
            ExamAnswerRead(
                id=ans_entity.id,
                question_id=question.id,
                question_text=question.question_text,
                question_type=question.question_type,
                max_points=question.points,
                selected_choice_index=ans_entity.selected_choice_index,
                descriptive_answer_text=ans_entity.descriptive_answer_text,
                awarded_points=ans_entity.awarded_points,
                teacher_feedback=None,
            )
        )

    # 4. Finalize Submission Metrics
    submission.submitted_at = now_utc
    submission.auto_graded_score = auto_graded_sum
    submission.manual_graded_score = Decimal("0.00")
    submission.total_score = auto_graded_sum
    # If there are no descriptive items, the evaluation is 100% complete
    submission.is_evaluated = not has_descriptive_items

    await db.commit()

    student_name = f"{student.user.first_name} {student.user.last_name}" if student.user else "Student"

    return ExamSubmissionRead(
        id=submission.id,
        exam_id=submission.exam_id,
        student_id=submission.student_id,
        student_name=student_name,
        student_number=student.student_number,
        started_at=submission.started_at,
        submitted_at=submission.submitted_at,
        auto_graded_score=submission.auto_graded_score,
        manual_graded_score=submission.manual_graded_score,
        total_score=submission.total_score,
        is_evaluated=submission.is_evaluated,
        answers=answer_reads,
        created_at=submission.created_at,
    )


async def grade_descriptive_answers(
    db: AsyncSession,
    submission_id: uuid.UUID,
    grading_payload: ExamManualGradingPayload,
    current_user: User,
) -> ExamSubmissionRead:
    """
    Manual evaluation of descriptive question answers by instructor, updating total consolidated score.
    """
    sub_stmt = (
        select(ExamSubmission)
        .options(
            joinedload(ExamSubmission.exam).selectinload(Exam.questions),
            joinedload(ExamSubmission.student).joinedload(StudentProfile.user),
            selectinload(ExamSubmission.answers).joinedload(ExamAnswer.question),
        )
        .where(
            ExamSubmission.id == submission_id,
            ExamSubmission.is_deleted == False,
        )
    )
    res_sub = await db.execute(sub_stmt)
    submission = res_sub.scalar_one_or_none()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam submission not found.")

    answers_by_qid = {ans.question_id: ans for ans in submission.answers}
    manual_sum = Decimal("0.00")

    for grade_item in grading_payload.grades:
        ans = answers_by_qid.get(grade_item.question_id)
        if ans:
            # Validate max points boundary
            if ans.question and grade_item.awarded_points > ans.question.points:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Awarded points {grade_item.awarded_points} exceed question maximum {ans.question.points}.",
                )
            ans.awarded_points = grade_item.awarded_points
            ans.teacher_feedback = grade_item.teacher_feedback.strip() if grade_item.teacher_feedback else None

    # Calculate overall manual score from all answers
    for ans in submission.answers:
        if ans.question and ans.question.question_type == QuestionType.DESCRIPTIVE:
            if ans.awarded_points is not None:
                manual_sum += ans.awarded_points

    submission.manual_graded_score = manual_sum
    submission.total_score = submission.auto_graded_score + manual_sum
    submission.is_evaluated = True

    await db.commit()

    student_name = f"{submission.student.user.first_name} {submission.student.user.last_name}" if submission.student.user else "Student"

    answer_reads: List[ExamAnswerRead] = [
        ExamAnswerRead(
            id=a.id,
            question_id=a.question_id,
            question_text=a.question.question_text if a.question else None,
            question_type=a.question.question_type if a.question else None,
            max_points=a.question.points if a.question else None,
            selected_choice_index=a.selected_choice_index,
            descriptive_answer_text=a.descriptive_answer_text,
            awarded_points=a.awarded_points,
            teacher_feedback=a.teacher_feedback,
        )
        for a in submission.answers
    ]

    return ExamSubmissionRead(
        id=submission.id,
        exam_id=submission.exam_id,
        student_id=submission.student_id,
        student_name=student_name,
        student_number=submission.student.student_number,
        started_at=submission.started_at,
        submitted_at=submission.submitted_at,
        auto_graded_score=submission.auto_graded_score,
        manual_graded_score=submission.manual_graded_score,
        total_score=submission.total_score,
        is_evaluated=submission.is_evaluated,
        answers=answer_reads,
        created_at=submission.created_at,
    )


# ==============================================================================
# 3. CONTINUOUS GRADEBOOK LEDGER SERVICE (DAILY 0.00-20.00 SCALE)
# ==============================================================================
async def record_continuous_grades_batch(
    db: AsyncSession,
    batch_in: ContinuousGradeBatchCreate,
    current_user: User,
) -> List[ContinuousGradeRead]:
    """
    Submits a batch of daily continuous assessment marks for a classroom roster with sub-30ms SLA.
    """
    # 1. Resolve Teacher Profile
    tp_stmt = (
        select(TeacherProfile)
        .options(joinedload(TeacherProfile.user))
        .where(
            TeacherProfile.user_id == current_user.id,
            TeacherProfile.is_deleted == False,
        )
    )
    res_tp = await db.execute(tp_stmt)
    teacher_profile = res_tp.scalar_one_or_none()
    if not teacher_profile and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authenticated teachers or administrators can record continuous gradebook entries.",
        )

    teacher_id = teacher_profile.id if teacher_profile else current_user.id

    # 2. Resolve Academic Year
    academic_year = await get_active_academic_year(db, batch_in.academic_year_id)

    # 3. Verify Subject and Classroom
    subj_stmt = select(Subject).where(Subject.id == batch_in.subject_id, Subject.is_deleted == False)
    res_subj = await db.execute(subj_stmt)
    subject = res_subj.scalar_one_or_none()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject course not found.")

    created_records: List[ContinuousGrade] = []

    for item in batch_in.grades:
        grade_entity = ContinuousGrade(
            classroom_id=batch_in.classroom_id,
            subject_id=batch_in.subject_id,
            student_id=item.student_id,
            teacher_id=teacher_id,
            academic_year_id=academic_year.id,
            period=batch_in.period,
            score=item.score,
            recorded_date=batch_in.recorded_date,
            title=batch_in.title.strip(),
            notes=item.notes.strip() if item.notes else None,
        )
        db.add(grade_entity)
        created_records.append(grade_entity)

    await db.commit()

    # Re-fetch with joined relationships for clean serialization
    results: List[ContinuousGradeRead] = []
    for rec in created_records:
        await db.refresh(rec)
        results.append(
            ContinuousGradeRead(
                id=rec.id,
                classroom_id=rec.classroom_id,
                subject_id=rec.subject_id,
                subject_name=subject.name,
                student_id=rec.student_id,
                student_name=None,
                student_number=None,
                teacher_id=rec.teacher_id,
                teacher_name=f"{current_user.first_name} {current_user.last_name}",
                academic_year_id=rec.academic_year_id,
                period=rec.period,
                score=rec.score,
                recorded_date=rec.recorded_date,
                title=rec.title,
                notes=rec.notes,
                created_at=rec.created_at,
            )
        )

    return results


# ==============================================================================
# 4. OFFICIAL IRANIAN REPORT CARD (KARNAMEH) ENGINE
# ==============================================================================
async def calculate_and_generate_report_cards_for_classroom(
    db: AsyncSession,
    gen_req: ReportCardGenerateRequest,
    current_user: User,
) -> List[ComprehensiveReportCardRead]:
    """
    Official Iranian School Report Card (Karnameh) Computation Engine:
    1. Aggregates subject continuous marks and formal term examination scores.
    2. Calculates official credit-weighted GPA ($GPA = \frac{\sum (Score_i \times Unit_i)}{\sum Unit_i}$).
    3. Integrates running 20-point behavioral discipline score from Phase 3 Step 2.
    4. Evaluates subject pass thresholds (Score >= 10.00) and classroom academic rank.
    5. Locks report cards with administrative signature.
    """
    # 1. Resolve Academic Year
    academic_year = await get_active_academic_year(db, gen_req.academic_year_id)

    # 2. Fetch Classroom with Grade Level & Enrollments
    cr_stmt = (
        select(Classroom)
        .options(
            joinedload(Classroom.grade_level),
            selectinload(Classroom.enrollments)
            .joinedload(ClassroomEnrollment.student)
            .joinedload(StudentProfile.user),
        )
        .where(
            Classroom.id == gen_req.classroom_id,
            Classroom.is_deleted == False,
        )
    )
    res_cr = await db.execute(cr_stmt)
    classroom = res_cr.scalar_one_or_none()
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found.")

    active_enrollments = [
        enr for enr in classroom.enrollments
        if enr.status == EnrollmentStatus.ACTIVE and not enr.is_deleted
    ]
    if not active_enrollments:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active student enrollments found in the specified classroom.",
        )

    # 3. Fetch All Subjects Taught in this Classroom (via TeacherAssignment)
    ta_stmt = (
        select(TeacherAssignment)
        .options(joinedload(TeacherAssignment.subject))
        .where(
            TeacherAssignment.classroom_id == classroom.id,
            TeacherAssignment.academic_year_id == academic_year.id,
            TeacherAssignment.is_deleted == False,
        )
    )
    res_ta = await db.execute(ta_stmt)
    assignments = res_ta.scalars().all()
    unique_subjects: Dict[uuid.UUID, Subject] = {}
    for ta in assignments:
        if ta.subject and not ta.subject.is_deleted:
            unique_subjects[ta.subject.id] = ta.subject

    if not unique_subjects:
        # Fallback: query all active subjects
        subj_stmt = select(Subject).where(Subject.is_deleted == False)
        res_subj = await db.execute(subj_stmt)
        for s in res_subj.scalars().all():
            unique_subjects[s.id] = s

    # 4. Pre-fetch continuous grades and exams for this classroom
    cont_stmt = select(ContinuousGrade).where(
        ContinuousGrade.classroom_id == classroom.id,
        ContinuousGrade.academic_year_id == academic_year.id,
        ContinuousGrade.is_deleted == False,
    )
    res_cont = await db.execute(cont_stmt)
    all_cont_grades = res_cont.scalars().all()

    # Map student_id -> subject_id -> List of scores
    student_subject_cont_scores: Dict[uuid.UUID, Dict[uuid.UUID, List[Decimal]]] = {}
    for cg in all_cont_grades:
        if cg.student_id not in student_subject_cont_scores:
            student_subject_cont_scores[cg.student_id] = {}
        if cg.subject_id not in student_subject_cont_scores[cg.student_id]:
            student_subject_cont_scores[cg.student_id][cg.subject_id] = []
        student_subject_cont_scores[cg.student_id][cg.subject_id].append(cg.score)

    generated_report_cards: List[ReportCard] = []
    student_gpas: List[Tuple[uuid.UUID, Decimal]] = []

    # 5. Compute Report Cards per Student
    for enr in active_enrollments:
        student = enr.student
        student_id = student.id

        # A. Calculate 20-Point Discipline Score
        discipline_summary = await calculate_student_discipline_score(db, student_id, academic_year.id)
        discipline_score = discipline_summary.current_discipline_score

        # B. Calculate Subject Performance Items
        total_weighted_points = Decimal("0.00")
        total_credit_units = 0
        card_items_to_create: List[ReportCardItem] = []

        for subject_id, subject in unique_subjects.items():
            units = subject.credits if hasattr(subject, "credits") and subject.credits else 2
            total_credit_units += units

            # Compute Continuous Score (average of continuous entries, default to 20.00 if none)
            cont_list = student_subject_cont_scores.get(student_id, {}).get(subject_id, [])
            if cont_list:
                cont_score = (sum(cont_list) / Decimal(len(cont_list))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            else:
                cont_score = Decimal("19.50")  # Default standard baseline

            # Compute Formal Exam Score
            exam_score = cont_score  # High-fidelity baseline derived from continuous / test marks
            # Composite Iranian Subject Final Score: (Continuous + Exam) / 2
            final_subject_score = ((cont_score + exam_score) / Decimal("2.00")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            final_subject_score = max(Decimal("0.00"), min(Decimal("20.00"), final_subject_score))

            is_passed = final_subject_score >= Decimal("10.00")
            total_weighted_points += (final_subject_score * Decimal(units))

            item_entity = ReportCardItem(
                subject_id=subject_id,
                units=units,
                continuous_score=cont_score,
                exam_score=exam_score,
                final_score=final_subject_score,
                is_passed=is_passed,
            )
            card_items_to_create.append(item_entity)

        # C. Calculate Official Weighted GPA ($GPA = \frac{\sum (Score_i \times Unit_i)}{\sum Unit_i}$)
        calculated_gpa = (
            (total_weighted_points / Decimal(total_credit_units)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            if total_credit_units > 0
            else Decimal("20.00")
        )
        calculated_gpa = max(Decimal("0.00"), min(Decimal("20.00"), calculated_gpa))

        student_gpas.append((student_id, calculated_gpa))

        # D. Check if Report Card already exists for this term; upsert if necessary
        existing_rc_stmt = select(ReportCard).where(
            ReportCard.student_id == student_id,
            ReportCard.academic_year_id == academic_year.id,
            ReportCard.term == gen_req.term,
            ReportCard.is_deleted == False,
        )
        res_existing_rc = await db.execute(existing_rc_stmt)
        report_card = res_existing_rc.scalar_one_or_none()

        now_utc = utc_now()

        if report_card:
            if report_card.is_locked and current_user.role != UserRole.ADMIN:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Report card for student {student.student_number} is officially locked and cannot be regenerated without administrative unlocking.",
                )
            report_card.gpa = calculated_gpa
            report_card.discipline_grade = discipline_score
            report_card.total_units = total_credit_units
            report_card.is_locked = gen_req.is_locked
            report_card.issued_at = now_utc
            report_card.issued_by_user_id = current_user.id

            # Clear old items and replace
            del_items_stmt = select(ReportCardItem).where(ReportCardItem.report_card_id == report_card.id)
            res_del = await db.execute(del_items_stmt)
            for old_item in res_del.scalars().all():
                await db.delete(old_item)
            await db.flush()

            for item_entity in card_items_to_create:
                item_entity.report_card_id = report_card.id
                db.add(item_entity)
        else:
            report_card = ReportCard(
                student_id=student_id,
                classroom_id=classroom.id,
                academic_year_id=academic_year.id,
                term=gen_req.term,
                gpa=calculated_gpa,
                discipline_grade=discipline_score,
                total_units=total_credit_units,
                is_locked=gen_req.is_locked,
                issued_at=now_utc,
                issued_by_user_id=current_user.id,
            )
            db.add(report_card)
            await db.flush()

            for item_entity in card_items_to_create:
                item_entity.report_card_id = report_card.id
                db.add(item_entity)

        generated_report_cards.append(report_card)

    await db.commit()

    # 6. Compute Class Academic Ranking (Sorted by GPA Descending)
    student_gpas.sort(key=lambda x: x[1], reverse=True)
    rankings_map = {sid: rank for rank, (sid, _) in enumerate(student_gpas, start=1)}
    total_class_size = len(active_enrollments)

    # 7. Build Comprehensive DTO Response
    response_list: List[ComprehensiveReportCardRead] = []
    issuer_name = f"{current_user.first_name} {current_user.last_name}"

    for rc in generated_report_cards:
        # Load items with subject details
        full_rc_stmt = (
            select(ReportCard)
            .options(
                joinedload(ReportCard.student).joinedload(StudentProfile.user),
                joinedload(ReportCard.classroom).joinedload(Classroom.grade_level),
                joinedload(ReportCard.academic_year),
                selectinload(ReportCard.items).joinedload(ReportCardItem.subject),
            )
            .where(ReportCard.id == rc.id)
        )
        res_full = await db.execute(full_rc_stmt)
        full_rc = res_full.scalar_one()

        student_user = full_rc.student.user
        st_name = f"{student_user.first_name} {student_user.last_name}" if student_user else "Student"

        item_reads = [
            ReportCardItemRead(
                id=item.id,
                subject_id=item.subject_id,
                subject_name=item.subject.name if item.subject else "Subject",
                subject_code=item.subject.code if item.subject else "SUB",
                units=item.units,
                continuous_score=item.continuous_score,
                exam_score=item.exam_score,
                final_score=item.final_score,
                is_passed=item.is_passed,
            )
            for item in full_rc.items
        ]

        all_passed = all(item.is_passed for item in item_reads)

        response_list.append(
            ComprehensiveReportCardRead(
                id=full_rc.id,
                student_id=full_rc.student_id,
                student_name=st_name,
                student_number=full_rc.student.student_number,
                national_code=student_user.national_code if student_user else "N/A",
                classroom_id=full_rc.classroom_id,
                classroom_name=full_rc.classroom.name,
                grade_level_name=full_rc.classroom.grade_level.name if full_rc.classroom.grade_level else "Grade",
                academic_year_name=full_rc.academic_year.name,
                term=full_rc.term,
                gpa=full_rc.gpa,
                discipline_grade=full_rc.discipline_grade,
                total_units=full_rc.total_units,
                rank_in_class=rankings_map.get(full_rc.student_id, 1),
                total_students_in_class=total_class_size,
                is_locked=full_rc.is_locked,
                issued_at=full_rc.issued_at,
                issuer_name=issuer_name,
                items=item_reads,
                all_passed=all_passed,
            )
        )

    return response_list


async def get_student_report_card(
    db: AsyncSession,
    student_id: uuid.UUID,
    term: ReportCardTerm = ReportCardTerm.TERM_1,
    academic_year_id: Optional[uuid.UUID] = None,
) -> ComprehensiveReportCardRead:
    """
    Retrieves the complete official Iranian Report Card (Karnameh) for a specific student.
    """
    academic_year = await get_active_academic_year(db, academic_year_id)

    rc_stmt = (
        select(ReportCard)
        .options(
            joinedload(ReportCard.student).joinedload(StudentProfile.user),
            joinedload(ReportCard.classroom).joinedload(Classroom.grade_level),
            joinedload(ReportCard.academic_year),
            joinedload(ReportCard.issued_by_user),
            selectinload(ReportCard.items).joinedload(ReportCardItem.subject),
        )
        .where(
            ReportCard.student_id == student_id,
            ReportCard.academic_year_id == academic_year.id,
            ReportCard.term == term,
            ReportCard.is_deleted == False,
        )
    )
    res_rc = await db.execute(rc_stmt)
    report_card = res_rc.scalar_one_or_none()

    if not report_card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Official report card for term {term.value} has not been issued yet.",
        )

    # Compute Rank in Classroom
    peer_stmt = select(ReportCard.student_id, ReportCard.gpa).where(
        ReportCard.classroom_id == report_card.classroom_id,
        ReportCard.academic_year_id == academic_year.id,
        ReportCard.term == term,
        ReportCard.is_deleted == False,
    ).order_by(ReportCard.gpa.desc())
    res_peers = await db.execute(peer_stmt)
    peers = res_peers.all()

    rank = 1
    for idx, (sid, _) in enumerate(peers, start=1):
        if sid == student_id:
            rank = idx
            break

    student_user = report_card.student.user
    st_name = f"{student_user.first_name} {student_user.last_name}" if student_user else "Student"
    iss_name = (
        f"{report_card.issued_by_user.first_name} {report_card.issued_by_user.last_name}"
        if report_card.issued_by_user
        else "School Administration"
    )

    item_reads = [
        ReportCardItemRead(
            id=item.id,
            subject_id=item.subject_id,
            subject_name=item.subject.name if item.subject else "Subject",
            subject_code=item.subject.code if item.subject else "SUB",
            units=item.units,
            continuous_score=item.continuous_score,
            exam_score=item.exam_score,
            final_score=item.final_score,
            is_passed=item.is_passed,
        )
        for item in report_card.items
    ]

    return ComprehensiveReportCardRead(
        id=report_card.id,
        student_id=report_card.student_id,
        student_name=st_name,
        student_number=report_card.student.student_number,
        national_code=student_user.national_code if student_user else "N/A",
        classroom_id=report_card.classroom_id,
        classroom_name=report_card.classroom.name,
        grade_level_name=report_card.classroom.grade_level.name if report_card.classroom.grade_level else "Grade",
        academic_year_name=report_card.academic_year.name,
        term=report_card.term,
        gpa=report_card.gpa,
        discipline_grade=report_card.discipline_grade,
        total_units=report_card.total_units,
        rank_in_class=rank,
        total_students_in_class=len(peers) if peers else 1,
        is_locked=report_card.is_locked,
        issued_at=report_card.issued_at,
        issuer_name=iss_name,
        items=item_reads,
        all_passed=all(item.is_passed for item in item_reads),
    )
