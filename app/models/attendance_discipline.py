"""
NextGen School Management Platform - Attendance & Student Disciplinary Models
SQLAlchemy 2.0 declarative models for daily and period-based attendance tracking,
behavioral incident management (merits & demerits), and running Iranian 20-point
discipline grade ledger with defensive indexing and lazy='raise' boundaries.
"""

from datetime import date, datetime
from decimal import Decimal
import enum
from typing import List, Optional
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
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


# ------------------------------------------------------------------------------
# Attendance Enums
# ------------------------------------------------------------------------------
class AttendanceStatus(str, enum.Enum):
    """Presence state of a student during a daily session or schedule slot."""
    PRESENT = "PRESENT"
    ABSENT_UNEXCUSED = "ABSENT_UNEXCUSED"
    ABSENT_EXCUSED = "ABSENT_EXCUSED"
    TARDY = "TARDY"
    EARLY_DEPARTURE = "EARLY_DEPARTURE"


# ------------------------------------------------------------------------------
# Disciplinary Enums
# ------------------------------------------------------------------------------
class IncidentType(str, enum.Enum):
    """Directional classification of a student behavioral event."""
    MERIT_POSITIVE = "MERIT_POSITIVE"      # Positive reinforcement (+ points)
    DEMERIT_NEGATIVE = "DEMERIT_NEGATIVE"  # Disciplinary infraction (- points)


class IncidentSeverity(str, enum.Enum):
    """Graduated severity level of disciplinary or behavioral incident."""
    MINOR = "MINOR"          # e.g., Uniform violation, missing homework (-0.25 to -0.5)
    MODERATE = "MODERATE"    # e.g., Classroom disruption, unexcused tardiness (-0.5 to -1.0)
    MAJOR = "MAJOR"          # e.g., Academic dishonesty, fighting, vandalism (-1.0 to -3.0)
    CRITICAL = "CRITICAL"    # e.g., Severe safety violation, suspension recommendation (-3.0 to -5.0)


# ------------------------------------------------------------------------------
# 1. Daily & Period Attendance Record Entity
# ------------------------------------------------------------------------------
class AttendanceRecord(BaseModel):
    """
    Daily or period-level student attendance tracking record.
    Supports atomic batch upsert per classroom session and tracks verification.
    """

    __tablename__ = "attendance_records"

    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Classroom section where attendance was taken",
    )

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Student whose presence is recorded",
    )

    schedule_slot_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("schedule_slots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Optional specific weekly schedule slot / period (null for whole-day attendance)",
    )

    date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
        doc="Calendar date of the attendance session",
    )

    status: Mapped[AttendanceStatus] = mapped_column(
        Enum(AttendanceStatus, name="attendance_status_enum", native_enum=True),
        default=AttendanceStatus.PRESENT,
        nullable=False,
        index=True,
        doc="Attendance status (PRESENT, ABSENT_UNEXCUSED, ABSENT_EXCUSED, TARDY, EARLY_DEPARTURE)",
    )

    minutes_late: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default=text("0"),
        nullable=False,
        doc="Minutes of tardiness if status is TARDY or EARLY_DEPARTURE",
    )

    excuse_reason: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Official justification or excuse documentation for absence/tardiness",
    )

    recorded_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Teacher or administrator user who recorded this attendance item",
    )

    is_verified_by_admin: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
        doc="Indicates if absence was formally validated by school administrative staff",
    )

    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Academic year associated with this attendance session",
    )

    # --------------------------------------------------------------------------
    # Defensive Relationships (lazy='raise' prevents N+1 query regressions)
    # --------------------------------------------------------------------------
    classroom: Mapped["app.models.academic.Classroom"] = relationship(
        "Classroom",
        lazy="raise",
    )

    student: Mapped["app.models.user.StudentProfile"] = relationship(
        "StudentProfile",
        lazy="raise",
    )

    schedule_slot: Mapped[Optional["app.models.schedule.ScheduleSlot"]] = relationship(
        "ScheduleSlot",
        lazy="raise",
    )

    recorded_by_user: Mapped[Optional["app.models.user.User"]] = relationship(
        "User",
        foreign_keys=[recorded_by_user_id],
        lazy="raise",
    )

    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )

    # --------------------------------------------------------------------------
    # Table Constraints & Composite Indexes
    # --------------------------------------------------------------------------
    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "date",
            "classroom_id",
            "schedule_slot_id",
            name="uq_student_attendance_session",
        ),
        Index("ix_attendance_classroom_date", "classroom_id", "date"),
        Index("ix_attendance_student_date", "student_id", "date"),
        Index("ix_attendance_year_date", "academic_year_id", "date"),
        Index("ix_attendance_status_date", "status", "date"),
    )


# ------------------------------------------------------------------------------
# 2. Student Disciplinary & Behavioral Record Entity
# ------------------------------------------------------------------------------
class DisciplinaryRecord(BaseModel):
    """
    Student behavioral incident and merit/demerit ledger entry.
    Feeds into the official Iranian 20-point discipline grade calculation engine
    with legal guardian audit and acknowledgment tracking.
    """

    __tablename__ = "disciplinary_records"

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Student subject of the merit or disciplinary record",
    )

    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Academic year during which the incident occurred",
    )

    incident_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
        doc="Calendar date of the behavioral event",
    )

    incident_type: Mapped[IncidentType] = mapped_column(
        Enum(IncidentType, name="incident_type_enum", native_enum=True),
        default=IncidentType.DEMERIT_NEGATIVE,
        nullable=False,
        index=True,
        doc="Classification as positive merit or negative demerit",
    )

    severity: Mapped[IncidentSeverity] = mapped_column(
        Enum(IncidentSeverity, name="incident_severity_enum", native_enum=True),
        default=IncidentSeverity.MINOR,
        nullable=False,
        index=True,
        doc="Graduated severity level (MINOR, MODERATE, MAJOR, CRITICAL)",
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        doc="Brief title/summary of the incident or commendation",
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Comprehensive factual description and context of the behavioral event",
    )

    point_impact: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        nullable=False,
        doc="Signed impact on the 20-point discipline score (e.g., -0.50, -2.00, +1.00)",
    )

    action_taken: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Corrective or recognition action implemented by school staff",
    )

    reported_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Staff member or teacher who reported the incident",
    )

    parent_notified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
        index=True,
        doc="Whether an alert was transmitted to student parents/guardians",
    )

    parent_acknowledged_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="UTC timestamp when a verified legal guardian reviewed and acknowledged this record",
    )

    # --------------------------------------------------------------------------
    # Defensive Relationships (lazy='raise' prevents N+1 query regressions)
    # --------------------------------------------------------------------------
    student: Mapped["app.models.user.StudentProfile"] = relationship(
        "StudentProfile",
        lazy="raise",
    )

    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )

    reported_by_user: Mapped[Optional["app.models.user.User"]] = relationship(
        "User",
        foreign_keys=[reported_by_user_id],
        lazy="raise",
    )

    # --------------------------------------------------------------------------
    # Table Constraints & Composite Indexes
    # --------------------------------------------------------------------------
    __table_args__ = (
        Index("ix_disciplinary_student_year_date", "student_id", "academic_year_id", "incident_date"),
        Index("ix_disciplinary_type_severity", "incident_type", "severity"),
    )
