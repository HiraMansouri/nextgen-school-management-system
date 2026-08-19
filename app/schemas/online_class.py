"""
NextGen School Management Platform - Online Classroom & WebRTC Schemas
Pydantic v2 strict schemas for Virtual Classroom provisioning, Token Issuance,
Participant Attendance Telemetry, and LiveKit Webhook Ingestion payloads.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional, Union
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.online_class import ParticipantRole, SessionStatus


# ------------------------------------------------------------------------------
# 1. Brief Helper Schemas
# ------------------------------------------------------------------------------
class TeacherBriefRead(BaseModel):
    """Compact summary of the hosting teacher profile."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    teacher_code: Optional[str] = None


class ClassroomBriefRead(BaseModel):
    """Compact summary of the assigned classroom."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    grade_level_name: Optional[str] = None


class CourseBriefRead(BaseModel):
    """Compact summary of the associated subject/course."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    subject_name: str
    subject_code: Optional[str] = None


# ------------------------------------------------------------------------------
# 2. Participant Log Schemas (Telemetry & Attendance)
# ------------------------------------------------------------------------------
class OnlineClassParticipantLogRead(BaseModel):
    """Attendance log and duration metrics for an online classroom attendee."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    user_id: uuid.UUID
    user_full_name: Optional[str] = None
    user_role: Optional[str] = None
    participant_role: ParticipantRole
    joined_at: datetime
    left_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    client_ip: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ------------------------------------------------------------------------------
# 3. Session Lifecycle Schemas
# ------------------------------------------------------------------------------
class OnlineClassSessionCreate(BaseModel):
    """Payload for scheduling a new online virtual classroom session."""
    title: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Session title (e.g. 'Grade 11 Physics - Newton Dynamics Live')",
        examples=["Grade 11 Physics - Newton Dynamics Live"],
    )
    teacher_assignment_id: uuid.UUID = Field(
        ...,
        description="UUID of the TeacherAssignment course offering",
    )
    classroom_id: uuid.UUID = Field(
        ...,
        description="UUID of the target Classroom section",
    )
    schedule_slot_id: Optional[uuid.UUID] = Field(
        default=None,
        description="Optional link to a recurring timetable ScheduleSlot",
    )
    academic_year_id: uuid.UUID = Field(
        ...,
        description="UUID of the operational AcademicYear",
    )
    scheduled_start_time: datetime = Field(
        ...,
        description="Scheduled start time in ISO 8601 UTC format",
    )
    is_recording_enabled: bool = Field(
        default=False,
        description="Enable server-side composite stream recording",
    )
    max_participants: int = Field(
        default=40,
        ge=2,
        le=200,
        description="Maximum permitted concurrent attendees",
    )


class OnlineClassSessionUpdate(BaseModel):
    """Payload for modifying a scheduled online virtual classroom session."""
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    scheduled_start_time: Optional[datetime] = None
    is_recording_enabled: Optional[bool] = None
    max_participants: Optional[int] = Field(None, ge=2, le=200)


class OnlineClassSessionRead(BaseModel):
    """Summary response representation of a Virtual Classroom session."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    room_name: str
    title: str
    teacher_assignment_id: uuid.UUID
    classroom_id: uuid.UUID
    schedule_slot_id: Optional[uuid.UUID] = None
    host_teacher_id: uuid.UUID
    academic_year_id: uuid.UUID
    status: SessionStatus
    scheduled_start_time: datetime
    actual_start_time: Optional[datetime] = None
    actual_end_time: Optional[datetime] = None
    is_recording_enabled: bool
    max_participants: int
    created_at: datetime
    updated_at: datetime

    # Denormalized / Eager-loaded Presentation Fields
    host_teacher_name: Optional[str] = None
    classroom_name: Optional[str] = None
    subject_name: Optional[str] = None
    active_participant_count: int = 0


class OnlineClassSessionDetailRead(OnlineClassSessionRead):
    """Detailed response representation with full roster logs and course metadata."""
    host_teacher: Optional[TeacherBriefRead] = None
    classroom: Optional[ClassroomBriefRead] = None
    course: Optional[CourseBriefRead] = None
    participant_logs: List[OnlineClassParticipantLogRead] = []


# ------------------------------------------------------------------------------
# 4. Token Issuance & WebRTC Credentials
# ------------------------------------------------------------------------------
class JoinTokenResponse(BaseModel):
    """LiveKit WebRTC Connection Credentials and Token Grants."""
    livekit_token: str = Field(..., description="Cryptographically signed JWT Access Token")
    livekit_url: str = Field(..., description="Target LiveKit WebRTC server endpoint URL")
    room_name: str = Field(..., description="Unique LiveKit room name")
    session_id: uuid.UUID = Field(..., description="Database UUID of the OnlineClassSession")
    participant_identity: str = Field(..., description="Unique participant identity (User UUID)")
    participant_name: str = Field(..., description="Display name of connecting participant")
    participant_role: ParticipantRole = Field(..., description="Assigned role: HOST, CO_HOST, PARTICIPANT")
    expires_in_seconds: int = Field(..., description="Token validity window in seconds")


# ------------------------------------------------------------------------------
# 5. LiveKit Webhook Ingestion Schemas
# ------------------------------------------------------------------------------
class WebhookRoomData(BaseModel):
    """Room metadata delivered in LiveKit webhook payloads."""
    sid: Optional[str] = None
    name: Optional[str] = None
    empty_timeout: Optional[int] = None
    max_participants: Optional[int] = None
    creation_time: Optional[Union[int, str]] = None
    turn_password: Optional[str] = None
    num_participants: Optional[int] = None


class WebhookParticipantData(BaseModel):
    """Participant metadata delivered in LiveKit webhook payloads."""
    sid: Optional[str] = None
    identity: Optional[str] = None
    state: Optional[Union[int, str]] = None
    name: Optional[str] = None
    joined_at: Optional[Union[int, str]] = None
    metadata: Optional[str] = None
    permission: Optional[Dict[str, Any]] = None


class WebhookEventSchema(BaseModel):
    """Validated structure of an incoming LiveKit Webhook delivery."""
    event: str = Field(
        ...,
        description="LiveKit event type: room_started, room_finished, participant_joined, participant_left, track_published",
        examples=["participant_joined"],
    )
    room: Optional[WebhookRoomData] = None
    participant: Optional[WebhookParticipantData] = None
    id: Optional[str] = None
    createdAt: Optional[Union[int, str]] = None
    raw_payload: Optional[Dict[str, Any]] = None
