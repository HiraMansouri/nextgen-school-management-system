"""
NextGen School Management Platform - Assignment Lifecycle & Submission Models
SQLAlchemy 2.0 declarative models for Homework Assignments, Multi-File Attachments,
and Student Submissions with defensive indexing, evaluation ledgers, and lazy='raise' constraints.
"""

from datetime import datetime
from decimal import Decimal
import enum
from typing import Any, Dict, List, Optional
import uuid

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel, utc_now


# ------------------------------------------------------------------------------
# Assignment & Submission Domain Enums
# ------------------------------------------------------------------------------
class SubmissionStatus(str, enum.Enum):
    """Lifecycle status of a student homework submission."""
    PENDING = "PENDING"           # Not yet submitted (or drafted)
    SUBMITTED = "SUBMITTED"       # Submitted on time
    LATE = "LATE"                 # Submitted after due date/time
    GRADED = "GRADED"             # Evaluated by instructor with score & feedback
    RESUBMITTED = "RESUBMITTED"   # Re-uploaded after teacher request
    MISSED = "MISSED"             # Deadline passed without any submission


# ------------------------------------------------------------------------------
# 1. Assignment Entity
# ------------------------------------------------------------------------------
class Assignment(BaseModel):
    """
    Homework or coursework assignment created by a teacher for an enrolled classroom.
    Supports multi-file attachments (JSONB metadata), strict or flexible deadlines,
    and automatic score boundary definitions.
    """

    __tablename__ = "assignments"

    teacher_assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to the teacher's course allocation",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target classroom section receiving the assignment",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Operational academic year",
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
        doc="Assignment title or summary header",
    )
    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Detailed assignment prompt, problem sets, and instructions",
    )
    max_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("20.00"),
        nullable=False,
        doc="Maximum attainable score (standard Iranian 0-20 scale)",
    )
    due_datetime: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        doc="Official submission deadline in UTC timestamptz",
    )
    allow_late_submissions: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        doc="Whether late submissions are permitted past the due date",
    )
    attachment_files: Mapped[List[Dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
        doc="Array of file metadata objects (file_name, file_url, file_size_bytes, mime_type)",
    )
    is_published: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        index=True,
        doc="Whether the assignment is visible to students and parents",
    )

    # Relationships (enforced with lazy='raise' to avoid inadvertent N+1 queries)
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
    submissions: Mapped[List["AssignmentSubmission"]] = relationship(
        "AssignmentSubmission",
        back_populates="assignment",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_assignments_classroom_due_pub", "classroom_id", "due_datetime", "is_published"),
        Index("ix_assignments_teacher_assignment", "teacher_assignment_id", "is_published"),
        Index("ix_assignments_academic_year", "academic_year_id", "is_published"),
    )


# ------------------------------------------------------------------------------
# 2. Assignment Submission Entity
# ------------------------------------------------------------------------------
class AssignmentSubmission(BaseModel):
    """
    Student homework submission ledger record.
    Tracks textual answers, multi-file attachments, submission timestamp,
    timeliness state (SUBMITTED vs. LATE), and qualitative/quantitative instructor evaluation.
    """

    __tablename__ = "assignment_submissions"

    assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to parent Assignment entity",
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to submitting StudentProfile",
    )
    submission_datetime: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
        index=True,
        doc="UTC timestamp of submission upload",
    )
    content_text: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Textual response, commentary, or student work body",
    )
    attachment_files: Mapped[List[Dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
        doc="List of submitted student attachment metadata (file_name, file_url, file_size_bytes, mime_type)",
    )
    status: Mapped[SubmissionStatus] = mapped_column(
        Enum(SubmissionStatus, name="submission_status_enum", native_enum=True),
        default=SubmissionStatus.SUBMITTED,
        nullable=False,
        index=True,
        doc="Current submission lifecycle state",
    )
    score: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2),
        nullable=True,
        doc="Awarded evaluation score (0.00 to assignment.max_score)",
    )
    teacher_feedback: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Qualitative pedagogical feedback from grading instructor",
    )
    graded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="UTC timestamp when evaluation was finalized",
    )
    graded_by_teacher_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Teacher profile that evaluated the submission",
    )

    # Relationships (lazy='raise')
    assignment: Mapped["Assignment"] = relationship(
        "Assignment",
        back_populates="submissions",
        lazy="raise",
    )
    student: Mapped["app.models.user.StudentProfile"] = relationship(
        "StudentProfile",
        lazy="raise",
    )
    graded_by_teacher: Mapped[Optional["app.models.user.TeacherProfile"]] = relationship(
        "TeacherProfile",
        lazy="raise",
    )

    __table_args__ = (
        # Guarantees a single active submission record per student per assignment
        UniqueConstraint("assignment_id", "student_id", name="uq_assignment_student_submission"),
        Index("ix_submissions_assignment_student", "assignment_id", "student_id"),
        Index("ix_submissions_student_status", "student_id", "status"),
        Index("ix_submissions_assignment_status", "assignment_id", "status"),
    )
