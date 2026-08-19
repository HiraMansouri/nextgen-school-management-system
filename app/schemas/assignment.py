"""
NextGen School Management Platform - Pydantic v2 Assignment & Submission Schemas
Strict domain models validating multi-file attachment metadata, assignment creation parameters,
deadline bounds, score validation ranges, and unified student/parent assignment feeds.
"""

from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.assignment import SubmissionStatus


# ------------------------------------------------------------------------------
# 1. File Attachment Metadata Schema
# ------------------------------------------------------------------------------
class FileAttachmentMetadata(BaseModel):
    """Metadata schema representing uploaded assignment/submission documents."""
    model_config = ConfigDict(from_attributes=True)

    file_name: str = Field(..., min_length=1, max_length=255, description="Original filename with extension")
    file_url: str = Field(..., min_length=5, max_length=1000, description="Secured URL or storage key path")
    file_size_bytes: int = Field(..., ge=1, le=52_428_800, description="File size in bytes (max 50MB)")
    mime_type: str = Field(..., min_length=3, max_length=120, description="MIME content type (e.g., application/pdf)")


# ------------------------------------------------------------------------------
# 2. Assignment Schemas
# ------------------------------------------------------------------------------
class AssignmentBase(BaseModel):
    """Base assignment attributes."""
    title: str = Field(..., min_length=2, max_length=200, description="Descriptive assignment title")
    description: str = Field(..., min_length=3, description="Assignment requirements and guidelines")
    max_score: Decimal = Field(
        default=Decimal("20.00"),
        ge=Decimal("1.00"),
        le=Decimal("100.00"),
        description="Maximum attainable score (default 20.00 for Iranian curriculum)",
    )
    due_datetime: datetime = Field(..., description="UTC submission deadline")
    allow_late_submissions: bool = Field(
        default=True,
        description="Whether students can submit after the due_datetime",
    )
    attachment_files: List[FileAttachmentMetadata] = Field(
        default_factory=list,
        description="List of teacher-uploaded assignment worksheets/attachments",
    )
    is_published: bool = Field(
        default=True,
        description="Published state making the assignment visible to students",
    )


class AssignmentCreate(AssignmentBase):
    """Schema for creating a new homework assignment."""
    teacher_assignment_id: uuid.UUID = Field(..., description="Teacher course assignment allocation ID")
    classroom_id: uuid.UUID = Field(..., description="Target Classroom ID")
    academic_year_id: uuid.UUID = Field(..., description="Operational Academic Year ID")

    @field_validator("due_datetime")
    @classmethod
    def validate_due_datetime_future(cls, v: datetime) -> datetime:
        """Ensures deadline is in the future when creating an assignment."""
        now = datetime.now(timezone.utc)
        target = v if v.tzinfo else v.replace(tzinfo=timezone.utc)
        if target <= now:
            raise ValueError("due_datetime must be set to a future date and time.")
        return target


class AssignmentUpdate(BaseModel):
    """Schema for updating assignment attributes."""
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = Field(None, min_length=3)
    max_score: Optional[Decimal] = Field(None, ge=Decimal("1.00"), le=Decimal("100.00"))
    due_datetime: Optional[datetime] = None
    allow_late_submissions: Optional[bool] = None
    attachment_files: Optional[List[FileAttachmentMetadata]] = None
    is_published: Optional[bool] = None


class AssignmentRead(AssignmentBase):
    """Public read schema for an assignment."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    teacher_assignment_id: uuid.UUID
    classroom_id: uuid.UUID
    academic_year_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    # Denormalized context fields for UI presentation
    subject_title: Optional[str] = None
    subject_code: Optional[str] = None
    teacher_name: Optional[str] = None
    classroom_name: Optional[str] = None


class AssignmentStatistics(BaseModel):
    """Aggregate evaluation statistics for teacher dashboard."""
    total_assigned: int = Field(..., description="Total enrolled students in classroom")
    total_submitted: int = Field(..., description="Total submissions received")
    total_graded: int = Field(..., description="Total submissions evaluated")
    average_score: Optional[Decimal] = Field(None, description="Average awarded score across graded submissions")
    submission_rate_percent: float = Field(..., description="Submission rate percentage")


class AssignmentDetailRead(AssignmentRead):
    """Detailed assignment schema with aggregate metrics."""
    stats: Optional[AssignmentStatistics] = None


# ------------------------------------------------------------------------------
# 3. Submission Schemas
# ------------------------------------------------------------------------------
class SubmissionCreate(BaseModel):
    """Payload for submitting an assignment."""
    content_text: Optional[str] = Field(None, max_length=10000, description="Written answer or commentary")
    attachment_files: List[FileAttachmentMetadata] = Field(
        default_factory=list,
        description="Uploaded student files and homework documents",
    )

    @model_validator(mode="after")
    def validate_content_or_files(self) -> "SubmissionCreate":
        """Requires either written response or at least one attached file."""
        if not self.content_text and not self.attachment_files:
            raise ValueError("A submission must include either written text content or at least one attached file.")
        return self


class SubmissionGradeUpdate(BaseModel):
    """Payload for grading and reviewing a submission."""
    score: Decimal = Field(
        ...,
        ge=Decimal("0.00"),
        description="Score awarded to the student (cannot be negative)",
    )
    teacher_feedback: Optional[str] = Field(
        None,
        max_length=5000,
        description="Qualitative commentary and recommendations",
    )


class StudentInfoBrief(BaseModel):
    """Brief student identity info for submission rosters."""
    model_config = ConfigDict(from_attributes=True)

    student_id: uuid.UUID
    user_id: uuid.UUID
    student_number: str
    full_name: str
    national_code: str


class SubmissionRead(BaseModel):
    """Schema representing an evaluated or submitted student submission."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    assignment_id: uuid.UUID
    student_id: uuid.UUID
    submission_datetime: datetime
    content_text: Optional[str] = None
    attachment_files: List[FileAttachmentMetadata] = Field(default_factory=list)
    status: SubmissionStatus
    score: Optional[Decimal] = None
    teacher_feedback: Optional[str] = None
    graded_at: Optional[datetime] = None
    graded_by_teacher_id: Optional[uuid.UUID] = None
    graded_by_teacher_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    # Student metadata
    student: Optional[StudentInfoBrief] = None


# ------------------------------------------------------------------------------
# 4. Student / Parent Unified Assignment Feed Item
# ------------------------------------------------------------------------------
class StudentAssignmentFeedItem(BaseModel):
    """
    Consolidated view for Student and Parent dashboards.
    Merges assignment core metadata with the student's personal submission state.
    """
    model_config = ConfigDict(from_attributes=True)

    # Assignment Metadata
    id: uuid.UUID
    title: str
    description: str
    max_score: Decimal
    due_datetime: datetime
    allow_late_submissions: bool
    attachment_files: List[FileAttachmentMetadata]
    subject_title: str
    subject_code: str
    teacher_name: str
    classroom_name: str

    # Student's Specific Submission State
    submission_status: SubmissionStatus
    is_overdue: bool
    can_submit: bool

    # Submission Details (if submitted)
    submission_id: Optional[uuid.UUID] = None
    submitted_at: Optional[datetime] = None
    student_content_text: Optional[str] = None
    student_attachments: List[FileAttachmentMetadata] = Field(default_factory=list)
    score: Optional[Decimal] = None
    teacher_feedback: Optional[str] = None
    graded_at: Optional[datetime] = None
    graded_by_teacher_name: Optional[str] = None
