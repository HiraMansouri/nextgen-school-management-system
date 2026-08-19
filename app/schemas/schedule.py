"""
NextGen School Management Platform - Weekly Timetable & Schedule Override Schemas
Pydantic v2 domain schemas covering validation, serialization, collision detection DTOs,
and unified daily timeline resolutions for students, parents, and teachers.
"""

from datetime import date, datetime, time
from typing import Dict, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.schedule import ChangeType, DayOfWeek


# ------------------------------------------------------------------------------
# 1. Weekly Schedule Slot Schemas
# ------------------------------------------------------------------------------
class ScheduleSlotCreate(BaseModel):
    """Payload for registering a recurring weekly schedule period."""
    classroom_id: uuid.UUID = Field(..., description="Target classroom section")
    teacher_assignment_id: uuid.UUID = Field(..., description="Approved teacher-to-subject allocation")
    academic_year_id: uuid.UUID = Field(..., description="Active operational academic year")
    day_of_week: DayOfWeek = Field(..., description="Day of instruction (SATURDAY through FRIDAY)")
    start_time: time = Field(..., description="Period start time (e.g. 08:00:00)")
    end_time: time = Field(..., description="Period conclusion time (e.g. 09:30:00)")
    room_override: Optional[str] = Field(None, max_length=50, description="Optional custom room/lab")

    @model_validator(mode="after")
    def validate_time_order(self) -> "ScheduleSlotCreate":
        if self.start_time >= self.end_time:
            raise ValueError("start_time must be strictly earlier than end_time.")
        return self


class ScheduleSlotRead(BaseModel):
    """Detailed representation of a weekly timetable slot with course & teacher metadata."""
    id: uuid.UUID
    classroom_id: uuid.UUID
    teacher_assignment_id: uuid.UUID
    academic_year_id: uuid.UUID
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    room_override: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    # Denormalized / Eager-loaded presentation fields
    subject_id: Optional[uuid.UUID] = None
    subject_code: Optional[str] = None
    subject_title: Optional[str] = None
    teacher_id: Optional[uuid.UUID] = None
    teacher_name: Optional[str] = None
    classroom_name: Optional[str] = None
    room_number: Optional[str] = None
    effective_room: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class WeeklyClassroomScheduleRead(BaseModel):
    """Structured weekly grid layout grouped by educational weekday."""
    classroom_id: uuid.UUID
    classroom_name: str
    academic_year_name: str
    days: Dict[DayOfWeek, List[ScheduleSlotRead]]
    total_slots_count: int


# ------------------------------------------------------------------------------
# 2. Daily Schedule Override Schemas
# ------------------------------------------------------------------------------
class DailyScheduleOverrideCreate(BaseModel):
    """Payload for logging a daily operational schedule override or cancellation."""
    schedule_slot_id: uuid.UUID = Field(..., description="Baseline weekly slot being modified")
    override_date: date = Field(..., description="Date of exception")
    academic_year_id: Optional[uuid.UUID] = Field(None, description="Operational academic year")
    is_cancelled: bool = Field(False, description="True if class session is cancelled")
    substitute_teacher_id: Optional[uuid.UUID] = Field(None, description="Optional substitute teacher")
    custom_start_time: Optional[time] = Field(None, description="Adjusted start time")
    custom_end_time: Optional[time] = Field(None, description="Adjusted end time")
    new_room: Optional[str] = Field(None, max_length=50, description="Adjusted room/hall")
    reason: Optional[str] = Field(None, max_length=1000, description="Administrative rationale")

    @model_validator(mode="after")
    def validate_override_logic(self) -> "DailyScheduleOverrideCreate":
        if self.custom_start_time and self.custom_end_time:
            if self.custom_start_time >= self.custom_end_time:
                raise ValueError("custom_start_time must be strictly earlier than custom_end_time.")

        if not self.is_cancelled:
            has_modification = any([
                self.substitute_teacher_id is not None,
                self.custom_start_time is not None,
                self.custom_end_time is not None,
                bool(self.new_room and self.new_room.strip()),
                bool(self.reason and self.reason.strip()),
            ])
            if not has_modification:
                raise ValueError(
                    "Non-cancelled overrides must specify at least one change: substitute teacher, custom time, new room, or reason."
                )
        return self


class DailyScheduleOverrideRead(BaseModel):
    """Detailed read representation of a daily schedule exception."""
    id: uuid.UUID
    schedule_slot_id: uuid.UUID
    override_date: date
    academic_year_id: uuid.UUID
    is_cancelled: bool
    substitute_teacher_id: Optional[uuid.UUID] = None
    substitute_teacher_name: Optional[str] = None
    custom_start_time: Optional[time] = None
    custom_end_time: Optional[time] = None
    new_room: Optional[str] = None
    reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------------------
# 3. Dynamic Daily Timeline Representation (Merged Resolution)
# ------------------------------------------------------------------------------
class DailyTimelineItem(BaseModel):
    """
    Unified resolved period on a specific date combining baseline weekly slot
    plus active daily exceptions (cancellations, substitutions, room/time changes).
    """
    slot_id: uuid.UUID
    date: date
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    subject_id: uuid.UUID
    subject_code: str
    subject_title: str
    classroom_id: uuid.UUID
    classroom_name: str
    room: str
    original_teacher_id: uuid.UUID
    original_teacher_name: str
    is_substituted: bool
    substitute_teacher_id: Optional[uuid.UUID] = None
    substitute_teacher_name: Optional[str] = None
    effective_teacher_name: str
    is_cancelled: bool
    cancellation_reason: Optional[str] = None
    is_rescheduled: bool
    has_override: bool
    override_id: Optional[uuid.UUID] = None

    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------------------
# 4. Schedule Notification Schemas
# ------------------------------------------------------------------------------
class ScheduleNotificationRead(BaseModel):
    """Dispatched schedule change notification item."""
    id: uuid.UUID
    recipient_user_id: uuid.UUID
    schedule_override_id: Optional[uuid.UUID] = None
    title: str
    message: str
    change_type: ChangeType
    is_read: bool
    sent_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BulkMarkNotificationsAsReadRequest(BaseModel):
    """Request DTO to acknowledge single/multiple or all notifications."""
    notification_ids: Optional[List[uuid.UUID]] = None
    mark_all: bool = False
