"""
NextGen School Management Platform - Core User & Profile Data Models
SQLAlchemy 2.0 declarative models with defensive indexing, lazy='raise' N+1 prevention,
unique constraints on credentials, and N:M parent-student custody links.
"""

import enum
import uuid
from datetime import date, datetime
from typing import List, Optional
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
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import BaseModel


# ------------------------------------------------------------------------------
# Core Enums
# ------------------------------------------------------------------------------
class UserRole(str, enum.Enum):
    """Authorized roles within the school management domain."""
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"
    PARENT = "PARENT"


class Gender(str, enum.Enum):
    """Biological / Administrative Gender."""
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"


class ParentRelationType(str, enum.Enum):
    """Legal/familial relationship between parent and student."""
    FATHER = "FATHER"
    MOTHER = "MOTHER"
    LEGAL_GUARDIAN = "LEGAL_GUARDIAN"
    OTHER = "OTHER"


# ------------------------------------------------------------------------------
# User Core Entity
# ------------------------------------------------------------------------------
class User(BaseModel):
    """
    Primary Authentication and Identity Entity.
    Enforces uniqueness across national code, verified phone number, and optional email.
    """

    __tablename__ = "users"

    # National Identifier (10-digit standardized code with checksum verification)
    national_code: Mapped[str] = mapped_column(
        String(10),
        unique=True,
        index=True,
        nullable=False,
        doc="Standardized 10-digit national code identifier",
    )

    # Phone Number (E.164 or Iranian format normalized, unique index)
    phone_number: Mapped[str] = mapped_column(
        String(15),
        unique=True,
        index=True,
        nullable=False,
        doc="Verified primary mobile phone number",
    )

    # Optional unique email address
    email: Mapped[Optional[str]] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=True,
        doc="Optional verified email address",
    )

    # Cryptographic password hash (Argon2id or Bcrypt)
    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        doc="Salted and stretched cryptographic password hash",
    )

    # Personal Name Details
    first_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        doc="Legal first name / given name",
    )
    last_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        doc="Legal last name / surname",
    )

    # Role-Based Access Control
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Assigned system authorization role",
    )

    # Security & Brute-Force Rate Limiting Audit
    failed_login_attempts: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        doc="Count of consecutive failed authentication attempts",
    )
    locked_until: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="Temporary account lockout expiration timestamp",
    )
    last_login_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="Audit timestamp of last successful authentication",
    )

    # 1:1 Polymorphic Role Profiles (Explicit lazy='raise' prevents N+1 query bottlenecks in async mode)
    teacher_profile: Mapped[Optional["TeacherProfile"]] = relationship(
        "TeacherProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="raise",
    )
    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        "StudentProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="raise",
    )
    parent_profile: Mapped[Optional["ParentProfile"]] = relationship(
        "ParentProfile",
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="raise",
    )

    # Composite Performance & Filter Indexes
    __table_args__ = (
        Index("ix_users_active_deleted", "is_active", "is_deleted"),
        Index("ix_users_role_active_deleted", "role", "is_active", "is_deleted"),
        Index("ix_users_full_name", "last_name", "first_name"),
    )

    @property
    def full_name(self) -> str:
        """Returns concatenated legal full name."""
        return f"{self.first_name} {self.last_name}".strip()


# ------------------------------------------------------------------------------
# Teacher Profile Entity
# ------------------------------------------------------------------------------
class TeacherProfile(BaseModel):
    """
    Teacher/Faculty Specific Domain Attributes.
    Linked 1:1 with User where role == TEACHER.
    """

    __tablename__ = "teacher_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
        doc="Foreign key reference to base User identity",
    )
    employee_id: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
        doc="Institutional staff/employee identifier code",
    )
    specialization: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        doc="Primary subject or pedagogical specialization",
    )
    hire_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        doc="Official start date of employment",
    )
    education_degree: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        doc="Highest academic credential achieved",
    )
    bio: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Professional biography and introductory notes",
    )

    # Inverted relationship
    user: Mapped["User"] = relationship(
        "User",
        back_populates="teacher_profile",
        lazy="raise",
    )


# ------------------------------------------------------------------------------
# Student Profile Entity
# ------------------------------------------------------------------------------
class StudentProfile(BaseModel):
    """
    Student Specific Domain Attributes.
    Linked 1:1 with User where role == STUDENT.
    """

    __tablename__ = "student_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
        doc="Foreign key reference to base User identity",
    )
    student_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=False,
        doc="Unique institutional student registry number",
    )
    grade_level: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        index=True,
        doc="Current academic grade level (e.g. 1 through 12)",
    )
    date_of_birth: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        doc="Date of birth for age and class eligibility verification",
    )
    gender: Mapped[Gender] = mapped_column(
        Enum(Gender, name="gender_enum", native_enum=True),
        nullable=False,
        doc="Student gender",
    )
    enrollment_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        doc="Initial matriculation and enrollment date",
    )
    blood_group: Mapped[Optional[str]] = mapped_column(
        String(5),
        nullable=True,
        doc="Medical blood group classification (e.g. A+, O-, AB+)",
    )
    emergency_contact_phone: Mapped[str] = mapped_column(
        String(15),
        nullable=False,
        doc="Emergency telephone number for urgent notifications",
    )

    # Inverted 1:1 User relationship
    user: Mapped["User"] = relationship(
        "User",
        back_populates="student_profile",
        lazy="raise",
    )

    # N:M Relationship to Parents via ParentStudentRelation association entity
    parent_relations: Mapped[List["ParentStudentRelation"]] = relationship(
        "ParentStudentRelation",
        back_populates="student",
        cascade="all, delete-orphan",
        lazy="raise",
    )


# ------------------------------------------------------------------------------
# Parent Profile Entity
# ------------------------------------------------------------------------------
class ParentProfile(BaseModel):
    """
    Parent/Guardian Specific Domain Attributes.
    Linked 1:1 with User where role == PARENT.
    """

    __tablename__ = "parent_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
        doc="Foreign key reference to base User identity",
    )
    occupation: Mapped[Optional[str]] = mapped_column(
        String(100),
        nullable=True,
        doc="Professional occupation or title",
    )
    workplace_address: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Workplace physical address and contact extension",
    )
    home_address: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Primary verified residential address",
    )

    # Inverted 1:1 User relationship
    user: Mapped["User"] = relationship(
        "User",
        back_populates="parent_profile",
        lazy="raise",
    )

    # N:M Relationship to Students via ParentStudentRelation association entity
    student_relations: Mapped[List["ParentStudentRelation"]] = relationship(
        "ParentStudentRelation",
        back_populates="parent",
        cascade="all, delete-orphan",
        lazy="raise",
    )


# ------------------------------------------------------------------------------
# Parent-Student Association Entity (N:M with Legal Custody Metadata)
# ------------------------------------------------------------------------------
class ParentStudentRelation(BaseModel):
    """
    Association Entity linking Parents and Students.
    Contains legal custody, pickup permissions, and primary notification designations.
    """

    __tablename__ = "parent_student_relations"

    parent_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("parent_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Foreign key to ParentProfile",
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Foreign key to StudentProfile",
    )
    relation_type: Mapped[ParentRelationType] = mapped_column(
        Enum(ParentRelationType, name="parent_relation_type_enum", native_enum=True),
        nullable=False,
        doc="Relationship designation (FATHER, MOTHER, LEGAL_GUARDIAN, OTHER)",
    )
    is_primary_contact: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        doc="Flag indicating primary recipient for SMS/calls and school notices",
    )
    has_legal_custody: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        doc="Legal custody authorization flag for school decisions",
    )
    can_pickup: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        doc="Authorized security flag for daily physical school dismissal pickup",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Special legal notes, court order references, or pickup instructions",
    )

    # Navigation Properties
    parent: Mapped["ParentProfile"] = relationship(
        "ParentProfile",
        back_populates="student_relations",
        lazy="raise",
    )
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile",
        back_populates="parent_relations",
        lazy="raise",
    )

    # Table Constraints & Composite Indexes
    __table_args__ = (
        UniqueConstraint("parent_id", "student_id", name="uq_parent_student_link"),
        Index("ix_parent_student_lookup", "parent_id", "student_id"),
        Index("ix_student_primary_contact", "student_id", "is_primary_contact"),
    )
