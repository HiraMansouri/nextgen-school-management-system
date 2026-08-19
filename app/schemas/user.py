"""
NextGen School Management Platform - Pydantic v2 Schemas
Strict data sanitization, Iranian national code checksum validation,
Iranian mobile phone format normalization, and profile linkage models.
"""

import re
import uuid
from datetime import date, datetime
from typing import List, Optional
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)
from app.models.user import Gender, ParentRelationType, UserRole


# ------------------------------------------------------------------------------
# Security & Sanitization Helper Functions
# ------------------------------------------------------------------------------
def validate_iranian_national_code(code: str) -> str:
    """
    Validates Iranian 10-digit national code against official Modulus-11 checksum algorithm.
    Rules:
    1. Must match exact 10 numeric digits.
    2. Cannot be 10 identical digits (e.g. '0000000000', '1111111111').
    3. Checksum verification:
       Sum(d[i] * (10 - i)) for i in 0..8
       Remainder = Sum % 11
       If Remainder < 2: Check_Digit must equal Remainder
       If Remainder >= 2: Check_Digit must equal (11 - Remainder)
    """
    code = code.strip()
    if not re.match(r"^\d{10}$", code):
        raise ValueError("National code must be exactly 10 numeric digits.")

    # Reject identical digits
    if len(set(code)) == 1:
        raise ValueError("Invalid national code: cannot consist of identical digits.")

    check_digit = int(code[9])
    total_sum = sum(int(code[i]) * (10 - i) for i in range(9))
    remainder = total_sum % 11

    is_valid = (remainder < 2 and check_digit == remainder) or (
        remainder >= 2 and check_digit == (11 - remainder)
    )

    if not is_valid:
        raise ValueError("Invalid national code checksum verification failed.")

    return code


def validate_iranian_phone_number(phone: str) -> str:
    """
    Validates and normalizes Iranian mobile numbers to standard international format '+989XXXXXXXXX'.
    Accepts:
    - '+989123456789' -> '+989123456789'
    - '00989123456789' -> '+989123456789'
    - '09123456789' -> '+989123456789'
    - '9123456789' -> '+989123456789'
    """
    clean = re.sub(r"[\s\-\(\)]", "", phone.strip())
    match = re.match(r"^(?:(?:\+98|0098|0)?)(9\d{9})$", clean)
    if not match:
        raise ValueError(
            "Invalid Iranian mobile phone number format. Expected format: +989XXXXXXXXX or 09XXXXXXXXX"
        )
    return f"+98{match.group(1)}"


def validate_password_strength(password: str) -> str:
    """
    OWASP ASVS Level 2 password complexity:
    - Minimum 8 characters
    - At least 1 uppercase letter
    - At least 1 lowercase letter
    - At least 1 numeric digit
    - At least 1 special symbol
    """
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters in length.")
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain at least one lowercase letter.")
    if not re.search(r"\d", password):
        raise ValueError("Password must contain at least one numeric digit.")
    if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?]", password):
        raise ValueError("Password must contain at least one special symbol.")
    return password


# ------------------------------------------------------------------------------
# Base Schema Configuration
# ------------------------------------------------------------------------------
class SchemaBase(BaseModel):
    """Pydantic v2 configuration baseline for all request/response DTOs."""

    model_config = ConfigDict(
        from_attributes=True,
        str_strip_whitespace=True,
        extra="forbid",
        validate_assignment=True,
    )


# ------------------------------------------------------------------------------
# User Core Schemas
# ------------------------------------------------------------------------------
class UserBase(SchemaBase):
    """Common baseline user identity fields."""

    national_code: str = Field(
        ...,
        description="Standard 10-digit national code identifier",
        examples=["0012345678"],
    )
    phone_number: str = Field(
        ...,
        description="Iranian mobile phone number",
        examples=["+989123456789", "09123456789"],
    )
    email: Optional[EmailStr] = Field(
        default=None,
        description="Optional verified corporate/personal email address",
    )
    first_name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description="Legal first name",
        examples=["Ali"],
    )
    last_name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description="Legal last name",
        examples=["Hosseini"],
    )
    role: UserRole = Field(
        ...,
        description="Assigned role in the school domain",
    )

    @field_validator("national_code")
    @classmethod
    def check_national_code(cls, v: str) -> str:
        return validate_iranian_national_code(v)

    @field_validator("phone_number")
    @classmethod
    def check_phone_number(cls, v: str) -> str:
        return validate_iranian_phone_number(v)


class UserCreate(UserBase):
    """Payload for registering a new user."""

    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Plaintext password to be salted and hashed on the server",
    )

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        return validate_password_strength(v)


class UserUpdate(SchemaBase):
    """Partial update payload for user identity."""

    first_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone_number: Optional[str] = Field(default=None)
    email: Optional[EmailStr] = Field(default=None)
    is_active: Optional[bool] = Field(default=None)

    @field_validator("phone_number")
    @classmethod
    def check_phone_number(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_iranian_phone_number(v)
        return None


class UserRead(UserBase):
    """Public read projection for user identity with audit metadata."""

    id: uuid.UUID
    is_active: bool
    is_deleted: bool
    created_at: datetime
    updated_at: datetime
    last_login_at: Optional[datetime] = None


# ------------------------------------------------------------------------------
# Teacher Profile Schemas
# ------------------------------------------------------------------------------
class TeacherProfileBase(SchemaBase):
    employee_id: str = Field(..., min_length=3, max_length=50, examples=["EMP-2024-001"])
    specialization: str = Field(..., min_length=2, max_length=150, examples=["Mathematics & Calculus"])
    hire_date: date = Field(..., examples=["2023-09-01"])
    education_degree: str = Field(..., min_length=2, max_length=100, examples=["Master of Education"])
    bio: Optional[str] = Field(default=None, max_length=1000)


class TeacherProfileCreate(TeacherProfileBase):
    user_id: uuid.UUID


class TeacherProfileUpdate(SchemaBase):
    specialization: Optional[str] = Field(default=None, min_length=2, max_length=150)
    education_degree: Optional[str] = Field(default=None, min_length=2, max_length=100)
    bio: Optional[str] = Field(default=None, max_length=1000)


class TeacherProfileRead(TeacherProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ------------------------------------------------------------------------------
# Student Profile Schemas
# ------------------------------------------------------------------------------
class StudentProfileBase(SchemaBase):
    student_number: str = Field(..., min_length=3, max_length=50, examples=["STD-2024-9081"])
    grade_level: int = Field(..., ge=1, le=12, description="Academic grade between 1 and 12")
    date_of_birth: date = Field(..., examples=["2010-05-15"])
    gender: Gender
    enrollment_date: date = Field(..., examples=["2023-09-23"])
    blood_group: Optional[str] = Field(default=None, max_length=5, examples=["O+"])
    emergency_contact_phone: str = Field(..., description="Emergency contact phone number")

    @field_validator("emergency_contact_phone")
    @classmethod
    def check_emergency_phone(cls, v: str) -> str:
        return validate_iranian_phone_number(v)


class StudentProfileCreate(StudentProfileBase):
    user_id: uuid.UUID


class StudentProfileUpdate(SchemaBase):
    grade_level: Optional[int] = Field(default=None, ge=1, le=12)
    blood_group: Optional[str] = Field(default=None, max_length=5)
    emergency_contact_phone: Optional[str] = None

    @field_validator("emergency_contact_phone")
    @classmethod
    def check_emergency_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return validate_iranian_phone_number(v)
        return None


class StudentProfileRead(StudentProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ------------------------------------------------------------------------------
# Parent Profile Schemas
# ------------------------------------------------------------------------------
class ParentProfileBase(SchemaBase):
    occupation: Optional[str] = Field(default=None, max_length=100, examples=["Software Engineer"])
    workplace_address: Optional[str] = Field(default=None, max_length=500)
    home_address: str = Field(..., min_length=5, max_length=500, examples=["Tehran, Valiasr St, No 120"])


class ParentProfileCreate(ParentProfileBase):
    user_id: uuid.UUID


class ParentProfileUpdate(SchemaBase):
    occupation: Optional[str] = Field(default=None, max_length=100)
    workplace_address: Optional[str] = Field(default=None, max_length=500)
    home_address: Optional[str] = Field(default=None, min_length=5, max_length=500)


class ParentProfileRead(ParentProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ------------------------------------------------------------------------------
# Parent-Student Association Link Schemas
# ------------------------------------------------------------------------------
class ParentStudentRelationBase(SchemaBase):
    relation_type: ParentRelationType
    is_primary_contact: bool = Field(default=False)
    has_legal_custody: bool = Field(default=True)
    can_pickup: bool = Field(default=True)
    notes: Optional[str] = Field(default=None, max_length=500)


class ParentStudentRelationCreate(ParentStudentRelationBase):
    parent_id: uuid.UUID
    student_id: uuid.UUID


class ParentStudentRelationUpdate(SchemaBase):
    relation_type: Optional[ParentRelationType] = None
    is_primary_contact: Optional[bool] = None
    has_legal_custody: Optional[bool] = None
    can_pickup: Optional[bool] = None
    notes: Optional[str] = None


class ParentStudentRelationRead(ParentStudentRelationBase):
    id: uuid.UUID
    parent_id: uuid.UUID
    student_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


# ------------------------------------------------------------------------------
# Aggregated Full Profile Projection Schema
# ------------------------------------------------------------------------------
class UserAggregateRead(UserRead):
    """Comprehensive composite response with populated 1:1 role profile."""

    teacher_profile: Optional[TeacherProfileRead] = None
    student_profile: Optional[StudentProfileRead] = None
    parent_profile: Optional[ParentProfileRead] = None
