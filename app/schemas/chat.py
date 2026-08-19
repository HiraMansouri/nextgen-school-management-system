"""
NextGen School Management Platform - Real-Time Chat & Channel Pydantic v2 Schemas
Strict domain typing, validation, and serialization schemas for Direct Messages,
Classroom Discussion Groups, One-Way Announcement Channels, and WebSocket Action/Event Protocols.
"""

from datetime import datetime
import enum
from typing import Any, Dict, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.chat import MemberRole, RoomType
from app.models.user import UserRole


# ==============================================================================
# 1. WEBSOCKET PROTOCOL ENUMS & EVENT CONTRACTS
# ==============================================================================
class WSActionType(str, enum.Enum):
    """Client-initiated WebSocket actions sent to the server."""
    PING = "PING"
    SUBSCRIBE_ROOM = "SUBSCRIBE_ROOM"
    UNSUBSCRIBE_ROOM = "UNSUBSCRIBE_ROOM"
    SEND_MESSAGE = "SEND_MESSAGE"
    TYPING = "TYPING"
    READ_RECEIPT = "READ_RECEIPT"
    PIN_MESSAGE = "PIN_MESSAGE"


class WSEventType(str, enum.Enum):
    """Server-pushed real-time events broadcasted to client sockets."""
    PONG = "PONG"
    ROOM_JOINED = "ROOM_JOINED"
    NEW_MESSAGE = "NEW_MESSAGE"
    USER_TYPING = "USER_TYPING"
    MESSAGE_READ = "MESSAGE_READ"
    MESSAGE_PINNED = "MESSAGE_PINNED"
    MESSAGE_EDITED = "MESSAGE_EDITED"
    ERROR = "ERROR"


class WSActionPayload(BaseModel):
    """Generic incoming action payload received from client WebSocket frame."""
    action: WSActionType
    room_id: Optional[uuid.UUID] = None
    message_text: Optional[str] = Field(default=None, max_length=5000)
    reply_to_message_id: Optional[uuid.UUID] = None
    attachment_files: Optional[List[Dict[str, Any]]] = None
    is_typing: Optional[bool] = None
    message_id: Optional[uuid.UUID] = None


class WSEventResponse(BaseModel):
    """Standardized server-to-client event structure."""
    event: WSEventType
    room_id: Optional[uuid.UUID] = None
    data: Any = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


# ==============================================================================
# 2. MESSAGE ATTACHMENT & SENDER IDENTITY SCHEMAS
# ==============================================================================
class ChatAttachmentItem(BaseModel):
    """Uploaded file attachment metadata structure."""
    file_name: str = Field(..., min_length=1, max_length=255)
    file_url: str = Field(..., min_length=1, max_length=1000)
    file_size_bytes: int = Field(..., ge=0)
    mime_type: str = Field(..., min_length=3, max_length=100)


class ChatSenderRead(BaseModel):
    """Brief sender profile for chat feed rendering."""
    id: uuid.UUID
    full_name: str
    first_name: str
    last_name: str
    role: UserRole
    avatar_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 3. CHAT MESSAGE SCHEMAS
# ==============================================================================
class ChatMessageCreate(BaseModel):
    """Payload for composing and dispatching a new chat message."""
    message_text: str = Field(..., min_length=1, max_length=5000, description="Message body text")
    reply_to_message_id: Optional[uuid.UUID] = Field(default=None, description="Optional threaded reply target")
    attachment_files: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="Array of file metadata")

    @field_validator("message_text")
    @classmethod
    def sanitize_message_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Message text cannot be empty or whitespace only.")
        return cleaned


class ChatMessageUpdate(BaseModel):
    """Payload for editing a previously sent message."""
    message_text: str = Field(..., min_length=1, max_length=5000)


class ChatMessageRead(BaseModel):
    """Complete serialized message entity for chat feeds with replies."""
    id: uuid.UUID
    room_id: uuid.UUID
    sender: ChatSenderRead
    message_text: str
    reply_to_message_id: Optional[uuid.UUID] = None
    reply_to_snippet: Optional[str] = None
    reply_to_sender_name: Optional[str] = None
    attachment_files: List[Dict[str, Any]] = []
    is_pinned: bool = False
    is_edited: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 4. CHAT ROOM MEMBER SCHEMAS
# ==============================================================================
class ChatMemberRead(BaseModel):
    """Participant information for room rosters and presence lists."""
    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    role: UserRole
    member_role: MemberRole
    is_muted: bool
    joined_at: datetime
    last_read_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatMemberRoleUpdate(BaseModel):
    """Administrative update for participant member role."""
    member_role: MemberRole
    is_muted: Optional[bool] = None


# ==============================================================================
# 5. CHAT ROOM SCHEMAS (DIRECT, GROUP & ANNOUNCEMENT)
# ==============================================================================
class DirectMessageCreate(BaseModel):
    """Payload for initiating a 1-on-1 direct conversation with another user."""
    target_user_id: uuid.UUID = Field(..., description="Recipient user UUID")
    initial_message: Optional[str] = Field(default=None, max_length=5000)


class ChatRoomCreate(BaseModel):
    """Payload for creating a classroom group or announcement channel."""
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    room_type: RoomType = Field(default=RoomType.CLASS_GROUP)
    classroom_id: Optional[uuid.UUID] = Field(default=None, description="Optional link to Classroom section")
    academic_year_id: Optional[uuid.UUID] = None
    participant_user_ids: Optional[List[uuid.UUID]] = Field(default=None, description="Explicit roster for custom rooms")

    @model_validator(mode="after")
    def validate_room_params(self) -> "ChatRoomCreate":
        if self.room_type in (RoomType.CLASS_GROUP, RoomType.ANNOUNCEMENT_CHANNEL):
            if not self.name and not self.classroom_id:
                raise ValueError("Group chats and announcement channels must specify a name or a linked classroom_id.")
        return self


class ChatRoomUpdate(BaseModel):
    """Schema for updating room title or archive status."""
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    is_archived: Optional[bool] = None


class ChatRoomRead(BaseModel):
    """Summary overview of a chat room for conversation list views."""
    id: uuid.UUID
    name: Optional[str] = None
    room_type: RoomType
    classroom_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    is_archived: bool
    created_by_user_id: uuid.UUID
    last_message: Optional[ChatMessageRead] = None
    unread_count: int = 0
    member_count: int = 0
    my_role: Optional[MemberRole] = None
    is_muted: bool = False
    can_post: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatRoomDetailRead(BaseModel):
    """Detailed chat room view including participant roster and pinned notices."""
    id: uuid.UUID
    name: Optional[str] = None
    room_type: RoomType
    classroom_id: Optional[uuid.UUID] = None
    academic_year_id: Optional[uuid.UUID] = None
    is_archived: bool
    created_by_user_id: uuid.UUID
    unread_count: int = 0
    my_role: Optional[MemberRole] = None
    is_muted: bool = False
    can_post: bool = True
    members: List[ChatMemberRead] = []
    pinned_messages: List[ChatMessageRead] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================================================================
# 6. ACTION SPECIFIC EVENT SCHEMAS
# ==============================================================================
class ChatTypingEvent(BaseModel):
    """Typing indicator broadcast data."""
    room_id: uuid.UUID
    user_id: uuid.UUID
    user_name: str
    is_typing: bool


class ChatReadReceiptEvent(BaseModel):
    """Read receipt acknowledgment broadcast data."""
    room_id: uuid.UUID
    user_id: uuid.UUID
    last_read_message_id: Optional[uuid.UUID] = None
    read_at: datetime
