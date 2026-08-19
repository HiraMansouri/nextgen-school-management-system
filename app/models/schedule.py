"""
NextGen School Management Platform - Weekly Timetable & Schedule Override Models
SQLAlchemy 2.0 declarative models for Weekly Schedule Slots, Daily Exceptions/Overrides,
and Automated Schedule Change Notifications with defensive indexing and collision prevention.
"""

from datetime import date, datetime, time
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
    String,
    Text,
    Time,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


# ------------------------------------------------------------------------------
# Schedule Domain Enums
# ------------------------------------------------------------------------------
class DayOfWeek(str, enum.Enum):
    """
    Standard Iranian & Middle Eastern Educational Weekday Classification.
    Week runs Saturday through Friday.
    """
    SATURDAY = "SATURDAY"     # شنبه
    SUNDAY = "SUNDAY"         # یکشنبه
    MONDAY = "MONDAY"         # دوشنبه
    TUESDAY = "TUESDAY"       # سه‌شنبه
    WEDNESDAY = "WEDNESDAY"   # چهارشنبه
    THURSDAY = "THURSDAY"     # پنج‌شنبه
    FRIDAY = "FRIDAY"         # جمعه (Weekend)


class ChangeType(str, enum.Enum):
    """Categorization of daily schedule override / change notification."""
    CANCELLATION = "CANCELLATION"       # Class cancelled for the day
    SUBSTITUTION = "SUBSTITUTION"       # Substitute teacher assigned
    TIME_CHANGE = "TIME_CHANGE"         # Custom start/end time adjusted
    ROOM_CHANGE = "ROOM_CHANGE"         # Class relocated to another room/lab
    GENERAL = "GENERAL"                 # General schedule announcement


# ------------------------------------------------------------------------------
# 1. Weekly Schedule Slot (Baseline Timetable)
# ------------------------------------------------------------------------------
class ScheduleSlot(BaseModel):
    """
    Recurring weekly timetable period for a Classroom and Course Offering.
    Defines recurring day of week, start time, end time, and room allocations.
    """

    __tablename__ = "schedule_slots"

    classroom_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to target Classroom section",
    )
    teacher_assignment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_assignments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to TeacherAssignment course offering",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to operational AcademicYear",
    )
    day_of_week: Mapped[DayOfWeek] = mapped_column(
        Enum(DayOfWeek, name="day_of_week_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Day of the week for recurring instruction",
    )
    start_time: Mapped[time] = mapped_column(
        Time,
        nullable=False,
        doc="Class period starting time",
    )
    end_time: Mapped[time] = mapped_column(
        Time,
        nullable=False,
        doc="Class period concluding time",
    )
    room_override: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        doc="Optional room/lab override if different from default classroom room_number",
    )

    # Relationships (lazy='raise' enforces intentional pre-fetching)
    classroom: Mapped["app.models.academic.Classroom"] = relationship(
        "Classroom",
        lazy="raise",
    )
    teacher_assignment: Mapped["app.models.academic.TeacherAssignment"] = relationship(
        "TeacherAssignment",
        lazy="raise",
    )
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )
    daily_overrides: Mapped[List["DailyScheduleOverride"]] = relationship(
        "DailyScheduleOverride",
        back_populates="schedule_slot",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # High-performance composite lookup indexes for collision engine and weekly grid views
        Index(
            "ix_schedule_slots_classroom_day_time",
            "classroom_id",
            "day_of_week",
            "start_time",
            "end_time",
        ),
        Index(
            "ix_schedule_slots_assignment_day_time",
            "teacher_assignment_id",
            "day_of_week",
            "start_time",
            "end_time",
        ),
        Index(
            "ix_schedule_slots_year_day",
            "academic_year_id",
            "day_of_week",
        ),
    )


# Alias for domain clarity
WeeklyTimetable = ScheduleSlot


# ------------------------------------------------------------------------------
# 2. Daily Schedule Override (Exceptions, Substitutions & Cancellations)
# ------------------------------------------------------------------------------
class DailyScheduleOverride(BaseModel):
    """
    Daily operational override for a specific date and baseline schedule slot.
    Handles teacher illness/absence, room renovations, exam rescheduling, or cancellations.
    """

    __tablename__ = "daily_schedule_overrides"

    schedule_slot_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("schedule_slots.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to baseline ScheduleSlot",
    )
    override_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
        doc="Specific calendar date when this exception takes effect",
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to operational AcademicYear",
    )
    is_cancelled: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        doc="If True, class is cancelled for this specific date",
    )
    substitute_teacher_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("teacher_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="FK to substitute TeacherProfile replacing the primary instructor",
    )
    custom_start_time: Mapped[Optional[time]] = mapped_column(
        Time,
        nullable=True,
        doc="Alternative start time if period is rescheduled",
    )
    custom_end_time: Mapped[Optional[time]] = mapped_column(
        Time,
        nullable=True,
        doc="Alternative end time if period is rescheduled",
    )
    new_room: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        doc="Alternative room or laboratory designation",
    )
    reason: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        doc="Administrative justification for the schedule override",
    )

    # Relationships
    schedule_slot: Mapped["ScheduleSlot"] = relationship(
        "ScheduleSlot",
        back_populates="daily_overrides",
        lazy="raise",
    )
    substitute_teacher: Mapped[Optional["app.models.user.TeacherProfile"]] = relationship(
        "TeacherProfile",
        lazy="raise",
    )
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship(
        "AcademicYear",
        lazy="raise",
    )
    notifications: Mapped[List["ScheduleNotification"]] = relationship(
        "ScheduleNotification",
        back_populates="schedule_override",
        lazy="raise",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # Fast composite lookups for daily timeline compilation and teacher daily assignments
        Index(
            "ix_daily_overrides_date_slot",
            "override_date",
            "schedule_slot_id",
        ),
        Index(
            "ix_daily_overrides_date_substitute",
            "override_date",
            "substitute_teacher_id",
        ),
        Index(
            "ix_daily_overrides_year_date",
            "academic_year_id",
            "override_date",
        ),
    )


# ------------------------------------------------------------------------------
# 3. Schedule Notification Entity
# ------------------------------------------------------------------------------
class ScheduleNotification(BaseModel):
    """
    Automated real-time notification record dispatched to students and parents
    upon creation of schedule overrides, cancellations, or substitutions.
    """

    __tablename__ = "schedule_notifications"

    recipient_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="FK to recipient User account",
    )
    schedule_override_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("daily_schedule_overrides.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
        doc="FK to triggering DailyScheduleOverride",
    )
    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        doc="Notification header subject",
    )
    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Detailed notification body text explaining schedule change",
    )
    change_type: Mapped[ChangeType] = mapped_column(
        Enum(ChangeType, name="schedule_change_type_enum", native_enum=True),
        default=ChangeType.GENERAL,
        nullable=False,
        index=True,
        doc="Classification of schedule modification",
    )
    is_read: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Flag indicating if recipient has viewed this notification",
    )
    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=datetime.utcnow,
        nullable=False,
        index=True,
        doc="Timestamp when notification was generated and queued",
    )

    # Relationships
    recipient_user: Mapped["app.models.user.User"] = relationship(
        "User",
        lazy="raise",
    )
    schedule_override: Mapped[Optional["DailyScheduleOverride"]] = relationship(
        "DailyScheduleOverride",
        back_populates="notifications",
        lazy="raise",
    )

    __table_args__ = (
        Index(
            "ix_schedule_notifications_recipient_unread",
            "recipient_user_id",
            "is_read",
            "sent_at",
        ),
    )
