"""
NextGen School Management Platform - Online Classroom & WebRTC Telemetry Models
SQLAlchemy 2.0 declarative models for LiveKit Virtual Classrooms, Live Stream Sessions,
Participant Telemetry Logging, and Automated Attendance Duration Tracking.
Enforces defensive indexing, lazy='raise' N+1 prevention, and composite query optimization.
"""

from datetime import datetime
import enum
from typing import List, Optional
import uuid

from sqlalchemy import (
    Boolean,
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

from app.models.base import BaseModel, utc_now


# ------------------------------------------------------------------------------
# Online Classroom Domain Enums
# ------------------------------------------------------------------------------
class SessionStatus(str, enum.Enum):
    """Lifecycle status of a virtual classroom stream session."""
    SCHEDULED = "SCHEDULED"    # Planned future session
    LIVE = "LIVE"              # Active broadcast / WebRTC room in session
    ENDED = "ENDED"            # Session concluded and archived
    CANCELLED = "CANCELLED"    # Session cancelled prior to execution


class ParticipantRole(str, enum.Enum):
    """WebRTC stream authority and grant level within an online session."""
    HOST = "HOST"                  # Primary instructor / room administrator
    CO_HOST = "CO_HOST"            # Secondary instructor / co-moderator
    PARTICIPANT = "PARTICIPANT"    # Student participant


# ------------------------------------------------------------------------------
# 1. Online Class Session Entity
# ------------------------------------------------------------------------------
class OnlineClassSession(BaseModel):
    """
    Virtual Classroom WebRTC LiveKit Session.
    Binds a Course Offering (TeacherAssignment), Classroom section, and Host Teacher.
    Manages session lifecycle, room credentials, recording flags, and participant limits.
    """

    __tablename__ = "online_class_sessions"

    room_name: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
        index=True,
        doc="Globally unique alphanumeric identifier for LiveKit WebRTC room provisioning",
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        doc="Descriptive session title (e.g., 'Grade 10 Geometry - Live Lecture 4')",
    )
    teacher_assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to associated course offering / teacher assignment",
    )
    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Target classroom section enrolled in this session",
    )
    schedule_slot_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("schedule_slots.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Optional link to baseline weekly timetable slot",
    )
    host_teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Primary faculty teacher hosting the session",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Operational academic year",
    )
    status: Mapped[SessionStatus] = mapped_column(
        Enum(SessionStatus, name="session_status_enum", native_enum=True),
        default=SessionStatus.SCHEDULED,
        nullable=False,
        index=True,
        doc="State machine status: SCHEDULED, LIVE, ENDED, CANCELLED",
    )
    scheduled_start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        doc="Planned start time in UTC",
    )
    actual_start_time: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="Exact UTC timestamp when host initiated the live stream",
    )
    actual_end_time: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="Exact UTC timestamp when session concluded",
    )
    is_recording_enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        doc="Whether server-side WebRTC composite recording is activated for this session",
    )
    max_participants: Mapped[int] = mapped_column(
        Integer,
        default=40,
        nullable=False,
        doc="Maximum permitted simultaneous attendees (class size cap)",
    )

    # Relationships (defensive lazy='raise' to eliminate N+1 latency)
    teacher_assignment: Mapped["app.models.academic.TeacherAssignment"] = relationship(
        "TeacherAssignment",
        lazy="raise",
    )
    classroom: Mapped["app.models.academic.Classroom"] = relationship(
        "Classroom",
        lazy="raise",
    )
    schedule_slot: Mapped[Optional["app.models.schedule.ScheduleSlot"]] = relationship(
        "ScheduleSlot",
        lazy="raise",
    )
    host_teacher: Mapped["app.models.user.TeacherProfile"] = relationship(
        "TeacherProfile",
        lazy="raise",
    )
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )
    participant_logs: Mapped[List["OnlineClassParticipantLog"]] = relationship(
        "OnlineClassParticipantLog",
        back_populates="session",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        Index(
            "ix_online_sessions_class_status_time",
            "classroom_id",
            "status",
            "scheduled_start_time",
        ),
        Index("ix_online_sessions_teacher_status", "host_teacher_id", "status"),
        Index("ix_online_sessions_academic_status", "academic_year_id", "status"),
    )


# ------------------------------------------------------------------------------
# 2. Online Class Participant Log Entity (Attendance & Telemetry)
# ------------------------------------------------------------------------------
class OnlineClassParticipantLog(BaseModel):
    """
    Participant attendance and engagement telemetry record for a virtual classroom session.
    Tracks join/leave timestamps from signed LiveKit Webhook events, computes net duration,
    and captures client IP and User Agent for audit logging.
    """

    __tablename__ = "online_class_participant_logs"

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("online_class_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to parent OnlineClassSession",
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to participant User identity",
    )
    participant_role: Mapped[ParticipantRole] = mapped_column(
        Enum(ParticipantRole, name="participant_role_enum", native_enum=True),
        default=ParticipantRole.PARTICIPANT,
        nullable=False,
        index=True,
        doc="Role grant of participant: HOST, CO_HOST, PARTICIPANT",
    )
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
        index=True,
        doc="UTC timestamp when the participant connected to the WebRTC room",
    )
    left_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="UTC timestamp when the participant disconnected from the WebRTC room",
    )
    duration_minutes: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
        doc="Calculated active attendance duration in whole minutes",
    )
    client_ip: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        doc="Client IP address recorded during token issuance or webhook connection",
    )
    user_agent: Mapped[Optional[str]] = mapped_column(
        String(300),
        nullable=True,
        doc="Client browser/device user agent string",
    )

    # Relationships
    session: Mapped["OnlineClassSession"] = relationship(
        "OnlineClassSession",
        back_populates="participant_logs",
        lazy="raise",
    )
    user: Mapped["app.models.user.User"] = relationship(
        "User",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_online_participant_logs_session_user", "session_id", "user_id"),
        Index("ix_online_participant_logs_user_joined", "user_id", "joined_at"),
        Index("ix_online_participant_logs_session_role", "session_id", "participant_role"),
    )
