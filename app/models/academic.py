"""
NextGen School Management Platform - Academic Hierarchy & Enrollment Data Models
SQLAlchemy 2.0 declarative models for Academic Years, Grade Levels, Classrooms,
Subjects, Teacher-to-Course Assignments, and Student Classroom Enrollments.
Includes defensive unique constraints, partial indexes, and lazy='raise' N+1 prevention.
"""

from datetime import date, datetime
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
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


# ------------------------------------------------------------------------------
# Academic Domain Enums
# ------------------------------------------------------------------------------
class GradeStage(str, enum.Enum):
    """Educational tier / school stage."""
    PRIMARY = "PRIMARY"                   # Grades 1 to 6 (دبستان)
    LOWER_SECONDARY = "LOWER_SECONDARY"   # Grades 7 to 9 (متوسطه اول)
    UPPER_SECONDARY = "UPPER_SECONDARY"   # Grades 10 to 12 (متوسطه دوم / دبیرستان)


class EnrollmentStatus(str, enum.Enum):
    """Lifecycle status of student enrollment in a classroom."""
    ACTIVE = "ACTIVE"
    TRANSFERRED = "TRANSFERRED"
    SUSPENDED = "SUSPENDED"
    COMPLETED = "COMPLETED"


# ------------------------------------------------------------------------------
# 1. Academic Year Entity
# ------------------------------------------------------------------------------
class AcademicYear(BaseModel):
    """
    Academic Calendar Year (e.g., '1403-1404' or '2025-2026').
    Guarantees exactly one active current academic year at any time.
    """

    __tablename__ = "academic_years"

    name: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
        doc="Human-readable academic year identifier (e.g. 1403-1404 / 2025-2026)",
    )
    start_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        doc="Official start date of the academic calendar",
    )
    end_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        doc="Official concluding date of the academic calendar",
    )
    is_current: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Flag indicating the active operational academic year",
    )

    # Relationships (lazy='raise' enforces intentional pre-fetching)
    classrooms: Mapped[List["Classroom"]] = relationship(
        "Classroom",
        back_populates="academic_year",
        lazy="raise",
        cascade="all, delete-orphan",
    )
    teacher_assignments: Mapped[List["TeacherAssignment"]] = relationship(
        "TeacherAssignment",
        back_populates="academic_year",
        lazy="raise",
        cascade="all, delete-orphan",
    )
    enrollments: Mapped[List["ClassroomEnrollment"]] = relationship(
        "ClassroomEnrollment",
        back_populates="academic_year",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # Partial unique index ensuring at most one active current year in PostgreSQL
        Index(
            "uq_academic_years_single_current",
            "is_current",
            unique=True,
            postgresql_where=text("is_current = true AND is_deleted = false"),
        ),
        Index("ix_academic_years_dates", "start_date", "end_date"),
    )


# ------------------------------------------------------------------------------
# 2. Grade Level Entity
# ------------------------------------------------------------------------------
class GradeLevel(BaseModel):
    """
    Standardized pedagogical level and curriculum track (e.g. Grade 10 - Mathematics).
    """

    __tablename__ = "grade_levels"

    name: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
        doc="Descriptive grade title (e.g., Grade 10 - Mathematics & Physics)",
    )
    stage: Mapped[GradeStage] = mapped_column(
        Enum(GradeStage, name="grade_stage_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Tier classification (PRIMARY, LOWER_SECONDARY, UPPER_SECONDARY)",
    )
    numeric_level: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        index=True,
        doc="Numeric ordinal level (1 through 12)",
    )
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Curriculum overview and major notes",
    )

    # Relationships
    classrooms: Mapped[List["Classroom"]] = relationship(
        "Classroom",
        back_populates="grade_level",
        lazy="raise",
    )
    subjects: Mapped[List["Subject"]] = relationship(
        "Subject",
        back_populates="grade_level",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_grade_levels_stage_numeric", "stage", "numeric_level"),
    )


# ------------------------------------------------------------------------------
# 3. Classroom Entity
# ------------------------------------------------------------------------------
class Classroom(BaseModel):
    """
    Physical or logical section/homeroom assigned to a Grade Level for an Academic Year.
    Enforces maximum student capacity guardrails (default 35).
    """

    __tablename__ = "classrooms"

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
        doc="Classroom section name (e.g., Class 101 - Math Alpha)",
    )
    grade_level_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("grade_levels.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
        doc="FK to pedagogical GradeLevel",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
        doc="FK to operational AcademicYear",
    )
    room_number: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        doc="Physical building room/hall indicator (e.g. Room B-204)",
    )
    capacity: Mapped[int] = mapped_column(
        Integer,
        default=35,
        nullable=False,
        doc="Maximum allowed active student enrollments",
    )

    # Inverted & nested relationships
    grade_level: Mapped["GradeLevel"] = relationship(
        "GradeLevel",
        back_populates="classrooms",
        lazy="raise",
    )
    academic_year: Mapped["AcademicYear"] = relationship(
        "AcademicYear",
        back_populates="classrooms",
        lazy="raise",
    )
    teacher_assignments: Mapped[List["TeacherAssignment"]] = relationship(
        "TeacherAssignment",
        back_populates="classroom",
        lazy="raise",
        cascade="all, delete-orphan",
    )
    enrollments: Mapped[List["ClassroomEnrollment"]] = relationship(
        "ClassroomEnrollment",
        back_populates="classroom",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        UniqueConstraint("name", "academic_year_id", name="uq_classrooms_name_per_year"),
        Index("ix_classrooms_year_grade", "academic_year_id", "grade_level_id"),
    )


# ------------------------------------------------------------------------------
# 4. Subject Entity
# ------------------------------------------------------------------------------
class Subject(BaseModel):
    """
    Curriculum course definition (e.g., MATH-10: Advanced Calculus).
    """

    __tablename__ = "subjects"

    code: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
        doc="Standardized course code identifier (e.g., MATH-101)",
    )
    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        index=True,
        doc="Official subject title (e.g., Physics & Mechanics)",
    )
    grade_level_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("grade_levels.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to pedagogical GradeLevel",
    )
    units: Mapped[int] = mapped_column(
        Integer,
        default=3,
        nullable=False,
        doc="Academic credits/units (1 to 4)",
    )
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Syllabus description and prerequisites",
    )

    # Relationships
    grade_level: Mapped["GradeLevel"] = relationship(
        "GradeLevel",
        back_populates="subjects",
        lazy="raise",
    )
    teacher_assignments: Mapped[List["TeacherAssignment"]] = relationship(
        "TeacherAssignment",
        back_populates="subject",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_subjects_grade_units", "grade_level_id", "units"),
    )


# ------------------------------------------------------------------------------
# 5. Teacher Assignment (Course Offering) Entity
# ------------------------------------------------------------------------------
class TeacherAssignment(BaseModel):
    """
    Allocation of a Teacher to teach a Subject inside a specific Classroom for an Academic Year.
    Uniqueness guard: Single teacher assignment per subject per classroom per year.
    """

    __tablename__ = "teacher_assignments"

    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("subjects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to assigned Subject",
    )
    teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to assigned TeacherProfile",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to target Classroom section",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to operational AcademicYear",
    )
    weekly_hours: Mapped[int] = mapped_column(
        Integer,
        default=4,
        nullable=False,
        doc="Total weekly scheduled instruction hours",
    )

    # Relationships
    subject: Mapped["Subject"] = relationship(
        "Subject",
        back_populates="teacher_assignments",
        lazy="raise",
    )
    teacher: Mapped["app.models.user.TeacherProfile"] = relationship(
        "TeacherProfile",
        lazy="raise",
    )
    classroom: Mapped["Classroom"] = relationship(
        "Classroom",
        back_populates="teacher_assignments",
        lazy="raise",
    )
    academic_year: Mapped["AcademicYear"] = relationship(
        "AcademicYear",
        back_populates="teacher_assignments",
        lazy="raise",
    )

    __table_args__ = (
        # Exactly one teacher can teach a specific subject in a classroom during a given academic year
        UniqueConstraint(
            "classroom_id",
            "subject_id",
            "academic_year_id",
            name="uq_teacher_assignments_classroom_subject_year",
        ),
        Index("ix_teacher_assignments_teacher_year", "teacher_id", "academic_year_id"),
        Index("ix_teacher_assignments_classroom_year", "classroom_id", "academic_year_id"),
    )


# ------------------------------------------------------------------------------
# 6. Student Classroom Enrollment Entity
# ------------------------------------------------------------------------------
class ClassroomEnrollment(BaseModel):
    """
    Roster enrollment binding a StudentProfile to a Classroom for an Academic Year.
    Zero-Trust Uniqueness Guard: Exactly ONE ACTIVE enrollment per student per academic year.
    """

    __tablename__ = "classroom_enrollments"

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to enrolled StudentProfile",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to target Classroom",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to operational AcademicYear",
    )
    enrollment_date: Mapped[date] = mapped_column(
        Date,
        default=date.today,
        nullable=False,
        doc="Official date student was admitted to classroom roster",
    )
    status: Mapped[EnrollmentStatus] = mapped_column(
        Enum(EnrollmentStatus, name="enrollment_status_enum", native_enum=True),
        default=EnrollmentStatus.ACTIVE,
        nullable=False,
        index=True,
        doc="Current roster status (ACTIVE, TRANSFERRED, SUSPENDED, COMPLETED)",
    )

    # Relationships
    student: Mapped["app.models.user.StudentProfile"] = relationship(
        "StudentProfile",
        lazy="raise",
    )
    classroom: Mapped["Classroom"] = relationship(
        "Classroom",
        back_populates="enrollments",
        lazy="raise",
    )
    academic_year: Mapped["AcademicYear"] = relationship(
        "AcademicYear",
        back_populates="enrollments",
        lazy="raise",
    )

    __table_args__ = (
        # Partial unique index: A student can only have ONE ACTIVE non-deleted enrollment per academic year
        Index(
            "uq_student_active_enrollment_per_year",
            "student_id",
            "academic_year_id",
            unique=True,
            postgresql_where=text("status = 'ACTIVE' AND is_deleted = false"),
        ),
        Index("ix_enrollments_classroom_status", "classroom_id", "status"),
        Index("ix_enrollments_student_status", "student_id", "status"),
    )
