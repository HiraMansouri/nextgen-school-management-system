"""
NextGen School Management Platform - Attendance & Discipline Pydantic v2 Schemas
Strict domain typing, validation, and serialization models for daily attendance logs,
classroom batch presence sheets, student behavioral incidents, and running 20-point
discipline grade summaries.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.attendance_discipline import (
    AttendanceStatus,
    IncidentSeverity,
    IncidentType,
)


# ------------------------------------------------------------------------------
# 1. Attendance Item & Batch Submission Schemas
# ------------------------------------------------------------------------------
class AttendanceItemSubmit(BaseModel):
    """Payload representing attendance state for a single student in a batch."""
    student_id: uuid.UUID = Field(..., description="Target student profile UUID")
    status: AttendanceStatus = Field(default=AttendanceStatus.PRESENT, description="Presence state")
    minutes_late: int = Field(default=0, ge=0, le=480, description="Tardy duration in minutes (0 to 480)")
    excuse_reason: Optional[str] = Field(default=None, max_length=1000, description="Optional excuse notes or documentation")

    @model_validator(mode="after")
    def validate_tardy_duration(self) -> "AttendanceItemSubmit":
        if self.status == AttendanceStatus.PRESENT and self.minutes_late > 0:
            # If minutes late is provided, coerce or ensure clean state
            pass
        if self.status == AttendanceStatus.TARDY and self.minutes_late == 0:
            # Default to 5 minutes tardy if not specified
            self.minutes_late = 5
        return self


class AttendanceBatchCreate(BaseModel):
    """Classroom-wide batch attendance submission payload submitted by teacher/admin."""
    classroom_id: uuid.UUID = Field(..., description="Classroom section UUID")
    date: date = Field(..., description="Calendar date of attendance")
    academic_year_id: Optional[uuid.UUID] = Field(None, description="Optional academic year (auto-inferred if omitted)")
    schedule_slot_id: Optional[uuid.UUID] = Field(None, description="Optional schedule slot/period UUID")
    records: List[AttendanceItemSubmit] = Field(..., min_length=1, description="List of student attendance entries")


class AttendanceRecordRead(BaseModel):
    """Detailed read representation of an individual attendance record."""
    id: uuid.UUID
    classroom_id: uuid.UUID
    student_id: uuid.UUID
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    schedule_slot_id: Optional[uuid.UUID] = None
    date: date
    status: AttendanceStatus
    minutes_late: int
    excuse_reason: Optional[str] = None
    recorded_by_user_id: Optional[uuid.UUID] = None
    recorded_by_name: Optional[str] = None
    is_verified_by_admin: bool
    academic_year_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ClassroomAttendanceStudentItem(BaseModel):
    """Student roster row in a classroom attendance sheet."""
    student_id: uuid.UUID
    student_name: str
    student_number: str
    national_code: str
    status: AttendanceStatus
    minutes_late: int
    excuse_reason: Optional[str] = None
    attendance_record_id: Optional[uuid.UUID] = None
    is_verified_by_admin: bool = False


class ClassroomAttendanceSheetRead(BaseModel):
    """Comprehensive attendance sheet for an entire classroom section on a given date/slot."""
    classroom_id: uuid.UUID
    classroom_name: str
    date: date
    schedule_slot_id: Optional[uuid.UUID] = None
    academic_year_id: uuid.UUID
    total_students: int
    present_count: int
    absent_unexcused_count: int
    absent_excused_count: int
    tardy_count: int
    early_departure_count: int
    attendance_rate_percent: float
    students: List[ClassroomAttendanceStudentItem]


class StudentAttendanceSummaryRead(BaseModel):
    """Aggregated attendance statistics for an individual student."""
    student_id: uuid.UUID
    student_name: str
    student_number: str
    academic_year_id: uuid.UUID
    total_days: int
    present_count: int
    absent_unexcused_count: int
    absent_excused_count: int
    tardy_count: int
    early_departure_count: int
    attendance_percentage: float
    recent_records: List[AttendanceRecordRead] = Field(default_factory=list)


# ------------------------------------------------------------------------------
# 2. Disciplinary & Behavioral Incident Schemas
# ------------------------------------------------------------------------------
class DisciplinaryRecordCreate(BaseModel):
    """Payload for logging a student merit or behavioral infraction."""
    student_id: uuid.UUID = Field(..., description="Target student profile UUID")
    academic_year_id: Optional[uuid.UUID] = Field(None, description="Academic year (inferred if omitted)")
    incident_date: date = Field(..., description="Date of behavioral incident")
    incident_type: IncidentType = Field(..., description="MERIT_POSITIVE or DEMERIT_NEGATIVE")
    severity: IncidentSeverity = Field(default=IncidentSeverity.MINOR, description="Severity grade")
    title: str = Field(..., min_length=2, max_length=200, description="Short title of incident")
    description: str = Field(..., min_length=3, description="Full factual narrative of incident")
    point_impact: Decimal = Field(..., description="Signed point impact (e.g. +1.00 or -0.50)")
    action_taken: Optional[str] = Field(None, max_length=2000, description="Corrective measure or reward")
    parent_notified: bool = Field(default=True, description="Whether to dispatch alert to parents")

    @model_validator(mode="after")
    def validate_point_impact_sign(self) -> "DisciplinaryRecordCreate":
        # Ensure merits are strictly positive and demerits are strictly negative
        if self.incident_type == IncidentType.MERIT_POSITIVE and self.point_impact < 0:
            self.point_impact = abs(self.point_impact)
        elif self.incident_type == IncidentType.DEMERIT_NEGATIVE and self.point_impact > 0:
            self.point_impact = -abs(self.point_impact)
        return self


class DisciplinaryRecordUpdate(BaseModel):
    """Payload for updating an existing disciplinary or merit record."""
    incident_date: Optional[date] = None
    incident_type: Optional[IncidentType] = None
    severity: Optional[IncidentSeverity] = None
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = Field(None, min_length=3)
    point_impact: Optional[Decimal] = None
    action_taken: Optional[str] = None
    parent_notified: Optional[bool] = None

    @model_validator(mode="after")
    def validate_point_impact_sign(self) -> "DisciplinaryRecordUpdate":
        if self.point_impact is not None and self.incident_type is not None:
            if self.incident_type == IncidentType.MERIT_POSITIVE and self.point_impact < 0:
                self.point_impact = abs(self.point_impact)
            elif self.incident_type == IncidentType.DEMERIT_NEGATIVE and self.point_impact > 0:
                self.point_impact = -abs(self.point_impact)
        return self


class DisciplinaryRecordRead(BaseModel):
    """Read schema for a student disciplinary / merit entry."""
    id: uuid.UUID
    student_id: uuid.UUID
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    academic_year_id: uuid.UUID
    incident_date: date
    incident_type: IncidentType
    severity: IncidentSeverity
    title: str
    description: str
    point_impact: Decimal
    action_taken: Optional[str] = None
    reported_by_user_id: Optional[uuid.UUID] = None
    reported_by_name: Optional[str] = None
    parent_notified: bool
    parent_acknowledged_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StudentDisciplineSummaryRead(BaseModel):
    """
    Consolidated student discipline ledger summary with running 20-point discipline grade.
    Iranian standard: Base score starts at 20.00; merits add, demerits subtract; clamped to [0.00, 20.00].
    """
    student_id: uuid.UUID
    student_name: str
    student_number: str
    academic_year_id: uuid.UUID
    base_score: Decimal = Field(default=Decimal("20.00"), description="Starting discipline score (20.00)")
    total_merits: Decimal = Field(..., description="Sum of positive merit points")
    total_demerits: Decimal = Field(..., description="Sum of negative demerit points (absolute value)")
    net_point_impact: Decimal = Field(..., description="Net delta applied to base score")
    current_discipline_score: Decimal = Field(..., description="Final clamped discipline score within [0.00, 20.00]")
    total_incidents: int
    incident_history: List[DisciplinaryRecordRead] = Field(default_factory=list)
