"""
NextGen School Management Platform - Real-Time Chat & Channel Data Models
SQLAlchemy 2.0 declarative models for Direct 1-on-1 Messages, Classroom Discussion Groups,
One-Way Announcement Channels, Room Memberships, and Persistent Chat Messages.
Enforces defensive indexing, lazy='raise' N+1 prevention, and composite query optimization.
"""

from datetime import datetime
import enum
from typing import Any, Dict, List, Optional
import uuid

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel, utc_now


# ------------------------------------------------------------------------------
# Chat Domain Enums
# ------------------------------------------------------------------------------
class RoomType(str, enum.Enum):
    """Structural classification of chat rooms."""
    DIRECT_MESSAGE = "DIRECT_MESSAGE"              # 1-on-1 direct conversation
    CLASS_GROUP = "CLASS_GROUP"                    # Classroom interactive discussion group
    ANNOUNCEMENT_CHANNEL = "ANNOUNCEMENT_CHANNEL"  # One-way broadcast channel (Admin/Teacher write-only)


class MemberRole(str, enum.Enum):
    """Membership privileges within a specific chat room."""
    OWNER = "OWNER"                                # Room creator / primary administrator
    ADMIN = "ADMIN"                                # Channel or group moderator with write/pin powers
    MODERATOR = "MODERATOR"                        # Co-moderator (e.g. co-teacher)
    MEMBER = "MEMBER"                              # Standard interactive participant (can post and read)
    SUBSCRIBER_READONLY = "SUBSCRIBER_READONLY"    # Read-only subscriber (students/parents in announcements)


# ------------------------------------------------------------------------------
# 1. Chat Room Entity
# ------------------------------------------------------------------------------
class ChatRoom(BaseModel):
    """
    Chat conversation space: Direct Message, Classroom Group, or Announcement Channel.
    Maintains metadata, optional classroom and academic year links, and archival state.
    """

    __tablename__ = "chat_rooms"

    name: Mapped[Optional[str]] = mapped_column(
        String(150),
        nullable=True,
        doc="Human-readable title (for group chats & announcement channels; null for DMs)",
    )
    room_type: Mapped[RoomType] = mapped_column(
        Enum(RoomType, name="room_type_enum", native_enum=True),
        nullable=False,
        index=True,
        doc="Type of room: DIRECT_MESSAGE, CLASS_GROUP, ANNOUNCEMENT_CHANNEL",
    )
    classroom_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("classrooms.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Associated classroom section for automated roster synchronization",
    )
    academic_year_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("academic_years.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Operational academic year",
    )
    is_archived: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Whether the room is archived and closed to new messages",
    )
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="User identity that created or initialized this room",
    )

    # Relationships (defensive lazy='raise' to eliminate N+1 latency)
    classroom: Mapped[Optional["app.models.academic.Classroom"]] = relationship(
        "Classroom",
        lazy="raise",
    )
    academic_year: Mapped[Optional["app.models.academic.AcademicYear"]] = relationship(
        "AcademicYear",
        lazy="raise",
    )
    created_by_user: Mapped["app.models.user.User"] = relationship(
        "User",
        foreign_keys=[created_by_user_id],
        lazy="raise",
    )
    members: Mapped[List["ChatRoomMember"]] = relationship(
        "ChatRoomMember",
        back_populates="room",
        cascade="all, delete-orphan",
        lazy="raise",
    )
    messages: Mapped[List["ChatMessage"]] = relationship(
        "ChatMessage",
        back_populates="room",
        cascade="all, delete-orphan",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_chat_rooms_type_active", "room_type", "is_archived", "is_deleted"),
        Index("ix_chat_rooms_classroom_type", "classroom_id", "room_type"),
    )


# ------------------------------------------------------------------------------
# 2. Chat Room Member Entity
# ------------------------------------------------------------------------------
class ChatRoomMember(BaseModel):
    """
    User membership record in a chat room.
    Tracks membership role, notification mute settings, read receipt watermarks, and join date.
    """

    __tablename__ = "chat_room_members"

    room_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("chat_rooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to parent ChatRoom",
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to member User identity",
    )
    member_role: Mapped[MemberRole] = mapped_column(
        Enum(MemberRole, name="member_role_enum", native_enum=True),
        default=MemberRole.MEMBER,
        nullable=False,
        index=True,
        doc="Permissions role in this room (OWNER, ADMIN, MODERATOR, MEMBER, SUBSCRIBER_READONLY)",
    )
    is_muted: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        doc="Whether push/in-app notifications are silenced for this room",
    )
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
        doc="UTC timestamp when the user joined the room",
    )
    last_read_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
        index=True,
        doc="Watermark timestamp for unread counter calculations and read receipts",
    )
    last_read_message_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        doc="ID of the last message acknowledged by the user",
    )

    # Relationships
    room: Mapped["ChatRoom"] = relationship(
        "ChatRoom",
        back_populates="members",
        lazy="raise",
    )
    user: Mapped["app.models.user.User"] = relationship(
        "User",
        foreign_keys=[user_id],
        lazy="raise",
    )

    __table_args__ = (
        UniqueConstraint("room_id", "user_id", name="uq_room_member"),
        Index("ix_chat_room_members_user_read", "user_id", "last_read_at"),
        Index("ix_chat_room_members_lookup", "room_id", "user_id"),
    )


# ------------------------------------------------------------------------------
# 3. Chat Message Entity
# ------------------------------------------------------------------------------
class ChatMessage(BaseModel):
    """
    Individual chat message record within a room.
    Supports textual messaging, threaded replies, multi-file attachments (JSONB),
    pinning, and message editing history.
    """

    __tablename__ = "chat_messages"

    room_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("chat_rooms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="Reference to target ChatRoom",
    )
    sender_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="User identity that authored the message",
    )
    message_text: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        doc="Sanitized message body text (1-5000 characters)",
    )
    reply_to_message_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("chat_messages.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        doc="Optional reference to parent message for threaded replies",
    )
    attachment_files: Mapped[List[Dict[str, Any]]] = mapped_column(
        JSONB,
        default=list,
        server_default=text("'[]'::jsonb"),
        nullable=False,
        doc="Array of uploaded file metadata objects (file_name, file_url, file_size_bytes, mime_type)",
    )
    is_pinned: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Whether this message is pinned at the top of the chat room",
    )
    is_edited: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        doc="Whether this message has undergone textual edits since creation",
    )

    # Relationships
    room: Mapped["ChatRoom"] = relationship(
        "ChatRoom",
        back_populates="messages",
        lazy="raise",
    )
    sender: Mapped["app.models.user.User"] = relationship(
        "User",
        foreign_keys=[sender_id],
        lazy="raise",
    )
    reply_to_message: Mapped[Optional["ChatMessage"]] = relationship(
        "ChatMessage",
        remote_side="ChatMessage.id",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_chat_messages_room_created", "room_id", text("created_at DESC")),
        Index("ix_chat_messages_sender_created", "sender_id", text("created_at DESC")),
        Index("ix_chat_messages_room_pinned", "room_id", "is_pinned"),
    )
