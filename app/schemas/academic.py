"""
NextGen School Management Platform - Academic Hierarchy & Enrollment Schemas
Pydantic v2 domain schemas covering validation, serialization, and eager-loaded representations
for Academic Years, Grade Levels, Classrooms, Subjects, Teacher Assignments, and Student Enrollments.
"""

from datetime import date, datetime
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.academic import EnrollmentStatus, GradeStage


# ------------------------------------------------------------------------------
# Academic Year Schemas
# ------------------------------------------------------------------------------
class AcademicYearBase(BaseModel):
    name: str = Field(
        ...,
        min_length=3,
        max_length=50,
        description="Academic Year label (e.g. 1403-1404 or 2025-2026)",
        examples=["1403-1404", "2025-2026"],
    )
    start_date: date = Field(..., description="Calendar start date")
    end_date: date = Field(..., description="Calendar end date")
    is_current: bool = Field(default=False, description="Whether this is the operational active academic year")

    @model_validator(mode="after")
    def validate_date_order(self) -> "AcademicYearBase":
        if self.start_date >= self.end_date:
            raise ValueError("start_date must be strictly before end_date.")
        return self


class AcademicYearCreate(AcademicYearBase):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class AcademicYearUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: Optional[str] = Field(None, min_length=3, max_length=50)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_current: Optional[bool] = None
    is_active: Optional[bool] = None


class AcademicYearRead(AcademicYearBase):
    id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------------------
# Grade Level Schemas
# ------------------------------------------------------------------------------
class GradeLevelBase(BaseModel):
    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description="Descriptive grade title",
        examples=["Grade 10 - Mathematics & Physics", "Grade 7 - General"],
    )
    stage: GradeStage = Field(..., description="Educational tier (PRIMARY, LOWER_SECONDARY, UPPER_SECONDARY)")
    numeric_level: int = Field(
        ...,
        ge=1,
        le=12,
        description="Numeric grade level between 1 and 12",
    )
    description: Optional[str] = Field(None, max_length=500)


class GradeLevelCreate(GradeLevelBase):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class GradeLevelRead(GradeLevelBase):
    id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------------------
# Subject Schemas
# ------------------------------------------------------------------------------
class SubjectBase(BaseModel):
    code: str = Field(
        ...,
        min_length=2,
        max_length=50,
        description="Standardized unique course code (e.g. MATH-101)",
        examples=["MATH-101", "PHYS-201", "LIT-301"],
    )
    title: str = Field(
        ...,
        min_length=2,
        max_length=150,
        description="Official subject title",
        examples=["Calculus & Geometry", "Experimental Physics"],
    )
    grade_level_id: uuid.UUID = Field(..., description="Target GradeLevel UUID")
    units: int = Field(default=3, ge=1, le=6, description="Academic units / credits")
    description: Optional[str] = Field(None, max_length=1000)

    @field_validator("code")
    @classmethod
    def normalize_code(cls, v: str) -> str:
        return v.strip().upper()


class SubjectCreate(SubjectBase):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class SubjectUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    title: Optional[str] = Field(None, min_length=2, max_length=150)
    units: Optional[int] = Field(None, ge=1, le=6)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class SubjectRead(SubjectBase):
    id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SubjectWithGradeRead(SubjectRead):
    grade_level_name: str
    grade_stage: GradeStage


# ------------------------------------------------------------------------------
# Classroom Schemas
# ------------------------------------------------------------------------------
class ClassroomBase(BaseModel):
    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        description="Classroom title (e.g., Section 101 - Alpha)",
        examples=["Class 101 - Math Alpha", "Class 102 - Bio Beta"],
    )
    grade_level_id: uuid.UUID = Field(..., description="GradeLevel UUID")
    academic_year_id: uuid.UUID = Field(..., description="AcademicYear UUID")
    room_number: Optional[str] = Field(None, max_length=50, description="Building room number")
    capacity: int = Field(
        default=35,
        ge=5,
        le=80,
        description="Maximum student seating capacity",
    )


class ClassroomCreate(ClassroomBase):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class ClassroomUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: Optional[str] = Field(None, min_length=2, max_length=100)
    room_number: Optional[str] = Field(None, max_length=50)
    capacity: Optional[int] = Field(None, ge=5, le=80)
    is_active: Optional[bool] = None


class ClassroomRead(ClassroomBase):
    id: uuid.UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ClassroomDetailRead(ClassroomRead):
    grade_level_name: str
    grade_stage: GradeStage
    numeric_level: int
    academic_year_name: str
    enrolled_students_count: int
    available_seats: int
    is_at_capacity: bool


# ------------------------------------------------------------------------------
# Teacher Assignment Schemas
# ------------------------------------------------------------------------------
class TeacherAssignmentCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    subject_id: uuid.UUID = Field(..., description="Subject UUID")
    teacher_id: uuid.UUID = Field(..., description="TeacherProfile UUID")
    classroom_id: uuid.UUID = Field(..., description="Classroom UUID")
    academic_year_id: uuid.UUID = Field(..., description="AcademicYear UUID")
    weekly_hours: int = Field(default=4, ge=1, le=20, description="Weekly instruction hours")


class TeacherAssignmentRead(BaseModel):
    id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: uuid.UUID
    weekly_hours: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TeacherAssignmentDetailRead(TeacherAssignmentRead):
    subject_code: str
    subject_title: str
    subject_units: int
    classroom_name: str
    classroom_room_number: Optional[str]
    teacher_name: str
    teacher_employee_id: str
    teacher_specialization: str
    academic_year_name: str


# ------------------------------------------------------------------------------
# Student Classroom Enrollment Schemas
# ------------------------------------------------------------------------------
class ClassroomEnrollmentCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    student_id: uuid.UUID = Field(..., description="StudentProfile UUID")
    classroom_id: uuid.UUID = Field(..., description="Classroom UUID")
    academic_year_id: uuid.UUID = Field(..., description="AcademicYear UUID")
    enrollment_date: date = Field(default_factory=date.today)
    status: EnrollmentStatus = Field(default=EnrollmentStatus.ACTIVE)


class BulkStudentEnrollmentRequest(BaseModel):
    """Payload for enrolling multiple students into a classroom in one transactional batch."""
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    student_ids: List[uuid.UUID] = Field(
        ...,
        min_length=1,
        max_length=60,
        description="List of StudentProfile UUIDs to enroll into target classroom",
    )
    enrollment_date: date = Field(default_factory=date.today)

    @field_validator("student_ids")
    @classmethod
    def ensure_unique_student_ids(cls, v: List[uuid.UUID]) -> List[uuid.UUID]:
        if len(v) != len(set(v)):
            raise ValueError("Duplicate student IDs provided in enrollment batch.")
        return v


class ClassroomEnrollmentRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: uuid.UUID
    enrollment_date: date
    status: EnrollmentStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------------------
# Roster & Scoped Views (RBAC Queries)
# ------------------------------------------------------------------------------
class StudentRosterItemRead(BaseModel):
    enrollment_id: uuid.UUID
    student_profile_id: uuid.UUID
    user_id: uuid.UUID
    student_number: str
    national_code: str
    first_name: str
    last_name: str
    full_name: str
    phone_number: str
    enrollment_date: date
    status: EnrollmentStatus


class ClassroomRosterRead(BaseModel):
    classroom_id: uuid.UUID
    classroom_name: str
    room_number: Optional[str]
    capacity: int
    enrolled_count: int
    available_seats: int
    grade_level_name: str
    academic_year_name: str
    students: List[StudentRosterItemRead]


class MyCourseItemRead(BaseModel):
    assignment_id: uuid.UUID
    subject_id: uuid.UUID
    subject_code: str
    subject_title: str
    units: int
    classroom_id: uuid.UUID
    classroom_name: str
    room_number: Optional[str]
    grade_level_name: str
    academic_year_id: uuid.UUID
    academic_year_name: str
    weekly_hours: int
    enrolled_students_count: int


class MyClassroomResponse(BaseModel):
    classroom_id: uuid.UUID
    classroom_name: str
    room_number: Optional[str]
    grade_level_name: str
    academic_year_name: str
    teachers: List[TeacherAssignmentDetailRead]
    classmates: List[StudentRosterItemRead]
