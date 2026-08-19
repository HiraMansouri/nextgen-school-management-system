"""
NextGen School Management Platform - Assessment, Gradebook & Karnameh Pydantic v2 Schemas
Strict domain typing, validation, and anti-cheating serialization schemas for Online Exams,
Question authoring, Student Submissions, Continuous Gradebook, and Official Iranian Report Cards (Karnameh).
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Any, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.assessment import (
    AssessmentPeriod,
    ExamStatus,
    ExamType,
    QuestionType,
    ReportCardTerm,
)


# ==============================================================================
# 1. QUESTION SCHEMAS & ANTI-CHEAT POLICIES
# ==============================================================================
class QuestionChoiceItem(BaseModel):
    """Multiple-choice option structure."""
    id: int
    text: str


class QuestionCreate(BaseModel):
    """Schema for authoring a test question within an examination."""
    question_text: str = Field(..., min_length=2, description="Problem statement or prompt")
    question_type: QuestionType = Field(default=QuestionType.MULTIPLE_CHOICE)
    points: Decimal = Field(default=Decimal("1.00"), ge=Decimal("0.25"), le=Decimal("20.00"))
    order_index: int = Field(default=1, ge=1)
    choices: Optional[List[str]] = Field(default=None, description="Array of option strings")
    correct_choice_index: Optional[int] = Field(default=None, ge=0, description="0-based index of correct option")
    sample_answer: Optional[str] = Field(default=None, max_length=5000, description="Rubric/grading guide")

    @model_validator(mode="after")
    def validate_question_integrity(self) -> "QuestionCreate":
        if self.question_type in (QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE):
            if not self.choices or len(self.choices) < 2:
                if self.question_type == QuestionType.TRUE_FALSE:
                    self.choices = ["صحیح (True)", "غلط (False)"]
                else:
                    raise ValueError("Multiple-choice questions must provide at least 2 distinct option choices.")
            if self.correct_choice_index is None:
                raise ValueError("Multiple-choice and True/False questions must specify a correct_choice_index.")
            if self.correct_choice_index >= len(self.choices):
                raise ValueError(f"correct_choice_index {self.correct_choice_index} out of bounds for choices list.")
        return self


class QuestionUpdate(BaseModel):
    """Partial update schema for existing test questions."""
    question_text: Optional[str] = Field(default=None, min_length=2)
    question_type: Optional[QuestionType] = None
    points: Optional[Decimal] = Field(default=None, ge=Decimal("0.25"), le=Decimal("20.00"))
    order_index: Optional[int] = Field(default=None, ge=1)
    choices: Optional[List[str]] = None
    correct_choice_index: Optional[int] = None
    sample_answer: Optional[str] = None


class QuestionStudentRead(BaseModel):
    """
    ANTI-CHEAT SECURE VIEW: Strictly omits correct_choice_index and sample_answer
    to protect exam integrity while a student is actively taking or reviewing a test.
    """
    id: uuid.UUID
    question_text: str
    question_type: QuestionType
    points: Decimal
    order_index: int
    choices: Optional[List[str]] = None

    model_config = ConfigDict(from_attributes=True)


class QuestionTeacherRead(BaseModel):
    """Complete question view for authorized instructors and school administrators."""
    id: uuid.UUID
    exam_id: uuid.UUID
    question_text: str
    question_type: QuestionType
    points: Decimal
    order_index: int
    choices: Optional[List[str]] = None
    correct_choice_index: Optional[int] = None
    sample_answer: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 2. EXAM SCHEMAS
# ==============================================================================
class ExamCreate(BaseModel):
    """Schema for scheduling and publishing a new online examination."""
    teacher_assignment_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    exam_type: ExamType = Field(default=ExamType.MULTIPLE_CHOICE)
    status: ExamStatus = Field(default=ExamStatus.DRAFT)
    total_score: Decimal = Field(default=Decimal("20.00"), ge=Decimal("1.00"), le=Decimal("100.00"))
    duration_minutes: int = Field(..., ge=5, le=360, description="Allowed test time in minutes")
    starts_at: datetime = Field(..., description="Start of exam availability window (UTC)")
    ends_at: datetime = Field(..., description="End of exam availability window (UTC)")
    shuffle_questions: bool = Field(default=True)
    questions: Optional[List[QuestionCreate]] = Field(default=None, description="Initial list of exam questions")

    @model_validator(mode="after")
    def validate_exam_timeframe(self) -> "ExamCreate":
        if self.ends_at <= self.starts_at:
            raise ValueError("Exam availability ends_at must be strictly greater than starts_at.")
        return self


class ExamUpdate(BaseModel):
    """Schema for modifying examination parameters or transitioning status."""
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = None
    exam_type: Optional[ExamType] = None
    status: Optional[ExamStatus] = None
    total_score: Optional[Decimal] = Field(default=None, ge=Decimal("1.00"), le=Decimal("100.00"))
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=360)
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    shuffle_questions: Optional[bool] = None

    @model_validator(mode="after")
    def validate_updated_timeframe(self) -> "ExamUpdate":
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValueError("Exam ends_at must be strictly greater than starts_at.")
        return self


class ExamRead(BaseModel):
    """Summary overview of an examination for feeds, rosters, and dashboards."""
    id: uuid.UUID
    teacher_assignment_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: uuid.UUID
    title: str
    description: Optional[str] = None
    exam_type: ExamType
    status: ExamStatus
    total_score: Decimal
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    shuffle_questions: bool
    questions_count: int = 0
    submissions_count: int = 0
    is_active: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExamStudentDetailRead(BaseModel):
    """Detailed exam view for a student attempting the test (questions stripped of answers)."""
    id: uuid.UUID
    title: str
    description: Optional[str] = None
    exam_type: ExamType
    status: ExamStatus
    total_score: Decimal
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    shuffle_questions: bool
    questions: List[QuestionStudentRead] = []

    model_config = ConfigDict(from_attributes=True)


class ExamTeacherDetailRead(BaseModel):
    """Comprehensive exam view for instructors and administrators with full keys."""
    id: uuid.UUID
    teacher_assignment_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: uuid.UUID
    title: str
    description: Optional[str] = None
    exam_type: ExamType
    status: ExamStatus
    total_score: Decimal
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    shuffle_questions: bool
    questions: List[QuestionTeacherRead] = []
    submissions_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 3. EXAM SUBMISSIONS, AUTO-GRADING & MANUAL EVALUATION
# ==============================================================================
class ExamAnswerItemSubmit(BaseModel):
    """Single answer response submitted by a student."""
    question_id: uuid.UUID
    selected_choice_index: Optional[int] = Field(default=None, ge=0)
    descriptive_answer_text: Optional[str] = Field(default=None, max_length=10000)


class ExamSubmitPayload(BaseModel):
    """Student submission payload containing responses for an exam."""
    answers: List[ExamAnswerItemSubmit] = Field(..., min_length=1, description="List of responses")


class ExamAnswerRead(BaseModel):
    """Individual evaluated student answer record."""
    id: uuid.UUID
    question_id: uuid.UUID
    question_text: Optional[str] = None
    question_type: Optional[QuestionType] = None
    max_points: Optional[Decimal] = None
    selected_choice_index: Optional[int] = None
    descriptive_answer_text: Optional[str] = None
    awarded_points: Optional[Decimal] = None
    teacher_feedback: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ExamSubmissionRead(BaseModel):
    """Consolidated student exam attempt report with auto & manual scores."""
    id: uuid.UUID
    exam_id: uuid.UUID
    student_id: uuid.UUID
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    started_at: datetime
    submitted_at: Optional[datetime] = None
    auto_graded_score: Decimal
    manual_graded_score: Decimal
    total_score: Decimal
    is_evaluated: bool
    answers: List[ExamAnswerRead] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExamManualGradingItem(BaseModel):
    """Teacher evaluation item for a single descriptive answer."""
    question_id: uuid.UUID
    awarded_points: Decimal = Field(..., ge=Decimal("0.00"), description="Points awarded")
    teacher_feedback: Optional[str] = Field(default=None, max_length=2000)


class ExamManualGradingPayload(BaseModel):
    """Batch manual grading payload for an exam submission."""
    grades: List[ExamManualGradingItem] = Field(..., min_length=1)


# ==============================================================================
# 4. CONTINUOUS GRADEBOOK SCHEMAS (DAILY 0-20 SCALE)
# ==============================================================================
class ContinuousGradeItemSubmit(BaseModel):
    """Individual student grade entry in a continuous assessment batch."""
    student_id: uuid.UUID
    score: Decimal = Field(..., ge=Decimal("0.00"), le=Decimal("20.00"), description="Score (0.00 - 20.00)")
    notes: Optional[str] = Field(default=None, max_length=500)


class ContinuousGradeBatchCreate(BaseModel):
    """Classroom roster batch continuous gradebook submission."""
    classroom_id: uuid.UUID
    subject_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    period: AssessmentPeriod = Field(default=AssessmentPeriod.CONTINUOUS_TERM_1)
    recorded_date: date = Field(default_factory=date.today)
    title: str = Field(..., min_length=2, max_length=150, description="Activity title (e.g. Pop Quiz 2, Homework Mark)")
    grades: List[ContinuousGradeItemSubmit] = Field(..., min_length=1)


class ContinuousGradeCreate(BaseModel):
    """Single student continuous grade creation schema."""
    classroom_id: uuid.UUID
    subject_id: uuid.UUID
    student_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    period: AssessmentPeriod
    score: Decimal = Field(..., ge=Decimal("0.00"), le=Decimal("20.00"))
    recorded_date: date = Field(default_factory=date.today)
    title: str = Field(..., min_length=2, max_length=150)
    notes: Optional[str] = None


class ContinuousGradeRead(BaseModel):
    """Serialized continuous grade ledger record."""
    id: uuid.UUID
    classroom_id: uuid.UUID
    subject_id: uuid.UUID
    subject_name: Optional[str] = None
    student_id: uuid.UUID
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    teacher_id: uuid.UUID
    teacher_name: Optional[str] = None
    academic_year_id: uuid.UUID
    period: AssessmentPeriod
    score: Decimal
    recorded_date: date
    title: str
    notes: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 5. OFFICIAL IRANIAN REPORT CARD (KARNAMEH) SCHEMAS
# ==============================================================================
class ReportCardGenerateRequest(BaseModel):
    """Request payload to compute and issue official report cards for a classroom."""
    classroom_id: uuid.UUID
    academic_year_id: Optional[uuid.UUID] = None
    term: ReportCardTerm = Field(default=ReportCardTerm.TERM_1)
    is_locked: bool = Field(default=True, description="Lock upon generation to prevent further score tampering")


class ReportCardItemRead(BaseModel):
    """Subject performance row inside an official report card."""
    id: uuid.UUID
    subject_id: uuid.UUID
    subject_name: str
    subject_code: str
    units: int = Field(..., ge=1, description="Subject credit units / coefficient weight (ضریب درس)")
    continuous_score: Decimal = Field(..., description="Continuous assessment score (نمره مستمر)")
    exam_score: Decimal = Field(..., description="Term examination score (نمره پایانی)")
    final_score: Decimal = Field(..., description="Final composite subject score (نمره نهایی)")
    is_passed: bool = Field(..., description="Passed threshold (final_score >= 10.00)")

    model_config = ConfigDict(from_attributes=True)


class ComprehensiveReportCardRead(BaseModel):
    """
    Complete official Iranian School Report Card (Karnameh) including student identity,
    course breakdown with coefficients, weighted term GPA, 20-point discipline grade,
    and class rank.
    """
    id: uuid.UUID
    student_id: uuid.UUID
    student_name: str
    student_number: str
    national_code: str
    classroom_id: uuid.UUID
    classroom_name: str
    grade_level_name: str
    academic_year_name: str
    term: ReportCardTerm
    gpa: Decimal = Field(..., description="Credit-weighted Grade Point Average (0.00 - 20.00 scale)")
    discipline_grade: Decimal = Field(..., description="Official running 20-point discipline grade (نمره انضباط)")
    total_units: int = Field(..., description="Total sum of course units (مجموع واحدها)")
    rank_in_class: Optional[int] = Field(default=None, description="Student numerical standing in classroom roster")
    total_students_in_class: int = Field(..., description="Total enrolled peers in classroom")
    is_locked: bool
    issued_at: datetime
    issuer_name: Optional[str] = None
    items: List[ReportCardItemRead] = []
    all_passed: bool = True

    model_config = ConfigDict(from_attributes=True)
