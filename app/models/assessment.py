"""
NextGen School Management Platform - Online Assessment, Continuous Gradebook & Karnameh Models
SQLAlchemy 2.0 declarative models for Online Exams, Questions, Student Submissions, Answers,
Continuous Grade Ledger, and Official Iranian Weighted Report Cards (Karnameh).
Includes defensive indexes, unique constraints, and lazy='raise' boundaries.
"""

from datetime import date, datetime
from decimal import Decimal
import enum
from typing import Any, List, Optional
import uuid

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


# ------------------------------------------------------------------------------
# Assessment Domain Enums
# ------------------------------------------------------------------------------
class ExamType(str, enum.Enum):
    """Format and evaluation style of an exam."""
    MULTIPLE_CHOICE = "MULTIPLE_CHOICE"
    DESCRIPTIVE = "DESCRIPTIVE"
    HYBRID = "HYBRID"


class ExamStatus(str, enum.Enum):
    """Operational lifecycle status of an exam."""
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class QuestionType(str, enum.Enum):
    """Supported question modalities."""
    MULTIPLE_CHOICE = "MULTIPLE_CHOICE"
    DESCRIPTIVE = "DESCRIPTIVE"
    TRUE_FALSE = "TRUE_FALSE"


class AssessmentPeriod(str, enum.Enum):
    """Academic evaluation intervals (Iranian school calendar)."""
    CONTINUOUS_TERM_1 = "CONTINUOUS_TERM_1"  # نمره مستمر نوبت اول
    MIDTERM_1 = "MIDTERM_1"                  # نمره میان‌ترم نوبت اول
    FINAL_TERM_1 = "FINAL_TERM_1"            # نمره پایانی نوبت اول (دی ماه)
    CONTINUOUS_TERM_2 = "CONTINUOUS_TERM_2"  # نمره مستمر نوبت دوم
    MIDTERM_2 = "MIDTERM_2"                  # نمره میان‌ترم نوبت دوم
    FINAL_TERM_2 = "FINAL_TERM_2"            # نمره پایانی نوبت دوم (خرداد ماه)


class ReportCardTerm(str, enum.Enum):
    """Official report card evaluation term."""
    TERM_1 = "TERM_1"        # کارنامه نوبت اول (دی ماه)
    TERM_2 = "TERM_2"        # کارنامه نوبت دوم (خرداد ماه)
    FULL_YEAR = "FULL_YEAR"  # کارنامه سالانه نهایی


# ------------------------------------------------------------------------------
# 1. Exam Entity
# ------------------------------------------------------------------------------
class Exam(BaseModel):
    """
    Online examination instance scheduled for a specific course, classroom, and academic year.
    """

    __tablename__ = "exams"

    teacher_assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Teacher assignment delivering the subject course",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target classroom taking the examination",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Associated academic year",
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        doc="Title of the examination (e.g., Grade 10 Calculus Midterm)",
    )
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Detailed exam guidelines, instructions, and syllabus coverage",
    )
    exam_type: Mapped[ExamType] = mapped_column(
        Enum(ExamType, name="exam_type_enum", native_enum=True),
        default=ExamType.MULTIPLE_CHOICE,
        nullable=False,
        index=True,
        doc="Evaluation format (Multiple Choice, Descriptive, or Hybrid)",
    )
    status: Mapped[ExamStatus] = mapped_column(
        Enum(ExamStatus, name="exam_status_enum", native_enum=True),
        default=ExamStatus.DRAFT,
        nullable=False,
        index=True,
        doc="Current lifecycle state",
    )
    total_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("20.00"),
        server_default=text("20.00"),
        nullable=False,
        doc="Maximum attainable score on the exam (Default: 20.00)",
    )
    duration_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        doc="Allowed duration in minutes once started",
    )
    starts_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        doc="Exam window availability start timestamp (UTC)",
    )
    ends_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        doc="Exam window availability end timestamp (UTC)",
    )
    shuffle_questions: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
        doc="Whether question order is randomized for students",
    )

    # Defensive Relationships
    teacher_assignment: Mapped["app.models.academic.TeacherAssignment"] = relationship(
        "TeacherAssignment",
        lazy="raise",
    )
    classroom: Mapped["app.models.academic.Classroom"] = relationship(
        "Classroom",
        lazy="raise",
    )
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )
    questions: Mapped[List["Question"]] = relationship(
        "Question",
        back_populates="exam",
        cascade="all, delete-orphan",
        order_by="Question.order_index",
        lazy="raise",
    )
    submissions: Mapped[List["ExamSubmission"]] = relationship(
        "ExamSubmission",
        back_populates="exam",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_exam_classroom_status", "classroom_id", "status"),
        Index("ix_exam_starts_ends", "starts_at", "ends_at"),
    )


# ------------------------------------------------------------------------------
# 2. Question Entity
# ------------------------------------------------------------------------------
class Question(BaseModel):
    """
    Individual test question or prompt within an examination.
    Correct answer indices and sample rubrics are isolated from student query schemas.
    """

    __tablename__ = "questions"

    exam_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("exams.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Parent examination",
    )
    question_text: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Question prompt or descriptive problem statement",
    )
    question_type: Mapped[QuestionType] = mapped_column(
        Enum(QuestionType, name="question_type_enum", native_enum=True),
        default=QuestionType.MULTIPLE_CHOICE,
        nullable=False,
        index=True,
        doc="Question format category",
    )
    points: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        default=Decimal("1.00"),
        server_default=text("1.00"),
        nullable=False,
        doc="Weight / point value of this specific question",
    )
    order_index: Mapped[int] = mapped_column(
        Integer,
        default=1,
        server_default=text("1"),
        nullable=False,
        doc="Default display sequence within the examination",
    )
    choices: Mapped[Optional[Any]] = mapped_column(
        JSONB,
        nullable=True,
        doc="List of option strings or objects for multiple choice questions",
    )
    correct_choice_index: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
        doc="0-based index of the correct multiple-choice option (Isolated from student DTOs)",
    )
    sample_answer: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Sample answer key or grading rubric for descriptive questions",
    )

    # Relationships
    exam: Mapped["Exam"] = relationship(
        "Exam",
        back_populates="questions",
        lazy="raise",
    )
    answers: Mapped[List["ExamAnswer"]] = relationship(
        "ExamAnswer",
        back_populates="question",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_question_exam_order", "exam_id", "order_index"),
    )


# ------------------------------------------------------------------------------
# 3. ExamSubmission Entity
# ------------------------------------------------------------------------------
class ExamSubmission(BaseModel):
    """
    Student exam attempt session and consolidated score record.
    """

    __tablename__ = "exam_submissions"

    exam_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("exams.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Examination instance attempted",
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Student candidate submitting the exam",
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        doc="UTC timestamp when the student initiated the exam timer",
    )
    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        index=True,
        doc="UTC timestamp when final answers were submitted",
    )
    auto_graded_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("0.00"),
        server_default=text("0.00"),
        nullable=False,
        doc="Computed score for auto-graded MCQ/TF items",
    )
    manual_graded_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("0.00"),
        server_default=text("0.00"),
        nullable=False,
        doc="Teacher evaluated score for descriptive items",
    )
    total_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("0.00"),
        server_default=text("0.00"),
        nullable=False,
        doc="Consolidated total score (auto_graded + manual_graded)",
    )
    is_evaluated: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
        index=True,
        doc="Whether all descriptive questions have been graded and score is final",
    )

    # Relationships
    exam: Mapped["Exam"] = relationship(
        "Exam",
        back_populates="submissions",
        lazy="raise",
    )
    student: Mapped["app.models.user.StudentProfile"] = relationship(
        "StudentProfile",
        lazy="raise",
    )
    answers: Mapped[List["ExamAnswer"]] = relationship(
        "ExamAnswer",
        back_populates="submission",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("exam_id", "student_id", name="uq_exam_student_submission"),
        Index("ix_submission_exam_student", "exam_id", "student_id"),
    )


# ------------------------------------------------------------------------------
# 4. ExamAnswer Entity
# ------------------------------------------------------------------------------
class ExamAnswer(BaseModel):
    """
    Individual response submitted by a student for a specific exam question.
    """

    __tablename__ = "exam_answers"

    submission_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("exam_submissions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Parent submission attempt",
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("questions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Question being answered",
    )
    selected_choice_index: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
        doc="Selected option index for multiple-choice questions",
    )
    descriptive_answer_text: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Written descriptive response text",
    )
    awarded_points: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(4, 2),
        nullable=True,
        doc="Points awarded by auto-grader or teacher evaluation",
    )
    teacher_feedback: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Instructor feedback for this answer",
    )

    # Relationships
    submission: Mapped["ExamSubmission"] = relationship(
        "ExamSubmission",
        back_populates="answers",
        lazy="raise",
    )
    question: Mapped["Question"] = relationship(
        "Question",
        back_populates="answers",
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("submission_id", "question_id", name="uq_submission_question_answer"),
    )


# ------------------------------------------------------------------------------
# 5. ContinuousGrade Entity (Daily Continuous Gradebook)
# ------------------------------------------------------------------------------
class ContinuousGrade(BaseModel):
    """
    Continuous assessment ledger entry recorded by a teacher (0.00-20.00 scale).
    """

    __tablename__ = "continuous_grades"

    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target classroom",
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Academic course subject",
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Student being graded",
    )
    teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Teacher recording the grade",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Academic calendar year",
    )
    period: Mapped[AssessmentPeriod] = mapped_column(
        Enum(AssessmentPeriod, name="assessment_period_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Grading period / interval",
    )
    score: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Continuous score on Iranian 0.00 - 20.00 scale",
    )
    recorded_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
        doc="Date on which the assessment was conducted",
    )
    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        doc="Assessment activity title (e.g., Oral Quiz 3, Lab Experiment, Weekly Test)",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Optional instructor pedagogical notes or qualitative remarks",
    )

    # Relationships
    classroom: Mapped["app.models.academic.Classroom"] = relationship("Classroom", lazy="raise")
    subject: Mapped["app.models.academic.Subject"] = relationship("Subject", lazy="raise")
    student: Mapped["app.models.user.StudentProfile"] = relationship("StudentProfile", lazy="raise")
    teacher: Mapped["app.models.user.TeacherProfile"] = relationship("TeacherProfile", lazy="raise")
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship("AcademicYear", lazy="raise")

    __table_args__ = (
        Index("ix_continuous_student_subject_period", "student_id", "subject_id", "period"),
        Index("ix_continuous_classroom_subject", "classroom_id", "subject_id"),
    )


# ------------------------------------------------------------------------------
# 6. ReportCard Entity (Official Iranian Karnameh)
# ------------------------------------------------------------------------------
class ReportCard(BaseModel):
    """
    Official Iranian School Report Card (Karnameh) featuring weighted GPA,
    discipline grade integration, total credit units, and administrative locking.
    """

    __tablename__ = "report_cards"

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Student recipient",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Classroom context at issuance",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Associated academic year",
    )
    term: Mapped[ReportCardTerm] = mapped_column(
        Enum(ReportCardTerm, name="report_card_term_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Term period (TERM_1, TERM_2, FULL_YEAR)",
    )
    gpa: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Official credit-weighted Grade Point Average (0.00 - 20.00 scale)",
    )
    discipline_grade: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Official running 20-point discipline grade (نمره انضباط)",
    )
    total_units: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        doc="Total sum of course credit units / coefficients (مجموع واحدها)",
    )
    is_locked: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
        index=True,
        doc="Whether this report card has been officially signed & locked by school administration",
    )
    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        doc="Issuance timestamp (UTC)",
    )
    issued_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Administrator user who generated/signed the report card",
    )

    # Relationships
    student: Mapped["app.models.user.StudentProfile"] = relationship("StudentProfile", lazy="raise")
    classroom: Mapped["app.models.academic.Classroom"] = relationship("Classroom", lazy="raise")
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship("AcademicYear", lazy="raise")
    issued_by_user: Mapped[Optional["app.models.user.User"]] = relationship(
        "User",
        foreign_keys=[issued_by_user_id],
        lazy="raise",
    )
    items: Mapped[List["ReportCardItem"]] = relationship(
        "ReportCardItem",
        back_populates="report_card",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("student_id", "academic_year_id", "term", name="uq_student_year_term_report_card"),
        Index("ix_report_card_classroom_term", "classroom_id", "academic_year_id", "term"),
    )


# ------------------------------------------------------------------------------
# 7. ReportCardItem Entity
# ------------------------------------------------------------------------------
class ReportCardItem(BaseModel):
    """
    Subject-level performance line item in the official report card.
    """

    __tablename__ = "report_card_items"

    report_card_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("report_cards.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Parent report card",
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Academic course subject",
    )
    units: Mapped[int] = mapped_column(
        Integer,
        default=1,
        server_default=text("1"),
        nullable=False,
        doc="Subject credit units / coefficient weight (ضریب درس)",
    )
    continuous_score: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Continuous assessment component score (نمره مستمر)",
    )
    exam_score: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Formal term examination score (نمره پایانی)",
    )
    final_score: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Composite final score for this course subject (نمره نهایی)",
    )
    is_passed: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
        doc="Whether the student passed this subject (Threshold: final_score >= 10.00)",
    )

    # Relationships
    report_card: Mapped["ReportCard"] = relationship(
        "ReportCard",
        back_populates="items",
        lazy="raise",
    )
    subject: Mapped["app.models.academic.Subject"] = relationship(
        "Subject",
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("report_card_id", "subject_id", name="uq_report_card_subject_item"),
    )
