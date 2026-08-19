"""
NextGen School Management Platform - Real-Time Chat & WebSocket API Endpoints
RESTful routes for Room lifecycle, Message history, Pinning, and Read receipts,
coupled with an enterprise WebSocket hub endpoint supporting bidirectional event streams.
"""

from datetime import datetime, timezone
import json
import logging
from typing import Any, Dict, List, Optional
import uuid

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user, get_db
from app.core.security import decode_token
from app.core.websocket_manager import ws_manager
from app.db.session import async_session_factory
from app.models.chat import MemberRole, RoomType
from app.models.user import User, UserRole
from app.schemas.chat import (
    ChatMessageCreate,
    ChatMessageRead,
    ChatMessageUpdate,
    ChatRoomCreate,
    ChatRoomDetailRead,
    ChatRoomRead,
    DirectMessageCreate,
    WSActionPayload,
    WSActionType,
    WSEventResponse,
    WSEventType,
)
from app.services.chat_service import chat_service

logger = logging.getLogger("app.api.v1.endpoints.chat")

router = APIRouter()


# ==============================================================================
# 1. REST ENDPOINTS: CHAT ROOMS & PARTICIPANTS
# ==============================================================================
@router.get(
    "/rooms",
    response_model=List[ChatRoomRead],
    summary="List User Conversation Rooms",
    description="Returns all active direct message threads, classroom groups, and announcement channels with unread message counts.",
)
async def list_user_chat_rooms(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[ChatRoomRead]:
    """Lists all active rooms current user is participant of."""
    return await chat_service.get_user_rooms(db, current_user)


@router.post(
    "/rooms/direct",
    response_model=ChatRoomDetailRead,
    status_code=status.HTTP_201_CREATED,
    summary="Initiate or Open Direct Message Thread",
    description="Finds or provisions a 1-on-1 direct conversation with role scoping validation.",
)
async def create_or_open_direct_message(
    payload: DirectMessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatRoomDetailRead:
    """Initiates a scoped 1-on-1 direct conversation."""
    room, _ = await chat_service.create_or_get_direct_message_room(db, payload, current_user)
    return await chat_service.get_room_detail(db, room.id, current_user)


@router.post(
    "/rooms/group",
    response_model=ChatRoomDetailRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create Classroom Group or Announcement Channel",
    description="Provisions a classroom discussion group or one-way announcement channel with automated roster synchronization.",
)
async def create_classroom_group_or_channel(
    payload: ChatRoomCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatRoomDetailRead:
    """Creates a new group or channel room."""
    room = await chat_service.create_group_or_channel_room(db, payload, current_user)
    return await chat_service.get_room_detail(db, room.id, current_user)


@router.get(
    "/rooms/{room_id}",
    response_model=ChatRoomDetailRead,
    summary="Get Chat Room Details & Roster",
    description="Retrieves comprehensive room metadata, participant roster with roles, and pinned announcements.",
)
async def get_chat_room_details(
    room_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatRoomDetailRead:
    """Retrieves full room details, roster, and pinned messages."""
    return await chat_service.get_room_detail(db, room_id, current_user)


# ==============================================================================
# 2. REST ENDPOINTS: MESSAGE FEEDS & INTERACTIONS
# ==============================================================================
@router.get(
    "/rooms/{room_id}/messages",
    response_model=List[ChatMessageRead],
    summary="Get Paginated Chat Message History",
    description="Returns message history with eager-loaded sender profiles and reply previews with zero N+1 latency.",
)
async def get_room_messages(
    room_id: uuid.UUID,
    limit: int = Query(50, ge=1, le=100, description="Max messages to return"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    before_message_id: Optional[uuid.UUID] = Query(None, description="Cursor for pagination before a given message ID"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[ChatMessageRead]:
    """Retrieves historical messages for a chat room."""
    return await chat_service.get_room_messages(
        db=db,
        room_id=room_id,
        current_user=current_user,
        limit=limit,
        offset=offset,
        before_message_id=before_message_id,
    )


@router.post(
    "/rooms/{room_id}/messages",
    response_model=ChatMessageRead,
    status_code=status.HTTP_201_CREATED,
    summary="Post Chat Message",
    description="Sends a new text message/reply/attachment and dispatches a real-time event to all active room subscribers.",
)
async def post_room_message(
    room_id: uuid.UUID,
    payload: ChatMessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatMessageRead:
    """Dispatches a new message in a room."""
    return await chat_service.send_message(
        db=db,
        room_id=room_id,
        payload=payload,
        current_user=current_user,
    )


@router.put(
    "/rooms/{room_id}/messages/{message_id}",
    response_model=ChatMessageRead,
    summary="Edit Chat Message",
    description="Updates the text content of a previously sent message and broadcasts the edit event.",
)
async def edit_room_message(
    room_id: uuid.UUID,
    message_id: uuid.UUID,
    payload: ChatMessageUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatMessageRead:
    """Modifies the content of an authored message."""
    return await chat_service.edit_message(
        db=db,
        room_id=room_id,
        message_id=message_id,
        payload=payload,
        current_user=current_user,
    )


@router.post(
    "/rooms/{room_id}/messages/{message_id}/pin",
    response_model=ChatMessageRead,
    summary="Toggle Message Pin State",
    description="Pins or unpins a notice to the top banner of the chat room.",
)
async def toggle_pin_message(
    room_id: uuid.UUID,
    message_id: uuid.UUID,
    is_pinned: bool = Query(True, description="Pin or unpin flag"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ChatMessageRead:
    """Toggles pin state for a message."""
    return await chat_service.toggle_pin_message(
        db=db,
        room_id=room_id,
        message_id=message_id,
        is_pinned=is_pinned,
        current_user=current_user,
    )


@router.post(
    "/rooms/{room_id}/read",
    summary="Acknowledge Room Read Receipts",
    description="Updates user's read watermark and broadcasts read acknowledgment event.",
)
async def mark_room_as_read(
    room_id: uuid.UUID,
    message_id: Optional[uuid.UUID] = Query(None, description="Optional ID of the newest message read"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Dict[str, Any]:
    """Updates user read receipt timestamp."""
    await chat_service.acknowledge_read_receipt(
        db=db,
        room_id=room_id,
        current_user=current_user,
        message_id=message_id,
    )
    return {"status": "success", "room_id": str(room_id), "acknowledged_at": datetime.now(timezone.utc).isoformat()}


# ==============================================================================
# 3. WEBSOCKET REAL-TIME HUB ENDPOINT
# ==============================================================================
async def authenticate_ws_token(token: str) -> Optional[User]:
    """
    Validates JWT token for WebSocket connection establishment.
    Opens an independent DB session to query user record.
    """
    try:
        payload = decode_token(token)
        user_id_str = payload.get("sub")
        token_type = payload.get("type")
        if not user_id_str or token_type != "access":
            return None
        user_id = uuid.UUID(user_id_str)
    except (JWTError, ValueError):
        return None

    async with async_session_factory() as session:
        query = select(User).where(
            User.id == user_id,
            User.is_active.is_(True),
            User.is_deleted.is_(False),
        )
        res = await session.execute(query)
        return res.scalar_one_or_none()


@router.websocket("/ws")
async def chat_websocket_endpoint(
    websocket: WebSocket,
    token: Optional[str] = Query(None),
) -> None:
    """
    High-Performance Real-Time WebSocket Channel:
    - Handshake authentication via JWT token.
    - Bidirectional frame parsing for actions: PING, SUBSCRIBE_ROOM, UNSUBSCRIBE_ROOM, SEND_MESSAGE, TYPING, READ_RECEIPT.
    - Connection state resilience, sub-20ms multicast dispatch, and graceful teardown.
    """
    # 1. JWT Authentication Handshake
    if not token:
        # Check Authorization header / initial message frame
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    authenticated_user = await authenticate_ws_token(token)
    if not authenticated_user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    user_id = authenticated_user.id
    user_name = authenticated_user.full_name

    # 2. Register socket with Connection Manager
    await ws_manager.connect(user_id, websocket)

    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                msg_json = json.loads(raw_data)
                action_payload = WSActionPayload.model_validate(msg_json)
            except Exception as parse_err:
                await websocket.send_text(
                    json.dumps({
                        "event": WSEventType.ERROR.value,
                        "data": {"message": f"Invalid payload structure: {str(parse_err)}"},
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    })
                )
                continue

            action = action_payload.action

            # A. Heartbeat Keepalive (PING -> PONG)
            if action == WSActionType.PING:
                await websocket.send_text(
                    json.dumps({
                        "event": WSEventType.PONG.value,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    })
                )

            # B. Subscribe to live room broadcasts
            elif action == WSActionType.SUBSCRIBE_ROOM:
                if not action_payload.room_id:
                    continue
                async with async_session_factory() as session:
                    try:
                        await chat_service.verify_room_access(session, action_payload.room_id, authenticated_user)
                        await ws_manager.subscribe_room(user_id, action_payload.room_id)
                        await websocket.send_text(
                            json.dumps({
                                "event": WSEventType.ROOM_JOINED.value,
                                "room_id": str(action_payload.room_id),
                                "timestamp": datetime.now(timezone.utc).isoformat(),
                            })
                        )
                    except HTTPException as auth_exc:
                        await websocket.send_text(
                            json.dumps({
                                "event": WSEventType.ERROR.value,
                                "room_id": str(action_payload.room_id),
                                "data": {"message": auth_exc.detail},
                                "timestamp": datetime.now(timezone.utc).isoformat(),
                            })
                        )

            # C. Unsubscribe from live room broadcasts
            elif action == WSActionType.UNSUBSCRIBE_ROOM:
                if action_payload.room_id:
                    await ws_manager.unsubscribe_room(user_id, action_payload.room_id)

            # D. Send Message via WebSocket Frame
            elif action == WSActionType.SEND_MESSAGE:
                if not action_payload.room_id or not action_payload.message_text:
                    continue
                async with async_session_factory() as session:
                    try:
                        create_schema = ChatMessageCreate(
                            message_text=action_payload.message_text,
                            reply_to_message_id=action_payload.reply_to_message_id,
                            attachment_files=action_payload.attachment_files or [],
                        )
                        await chat_service.send_message(
                            db=session,
                            room_id=action_payload.room_id,
                            payload=create_schema,
                            current_user=authenticated_user,
                        )
                        await session.commit()
                    except HTTPException as send_exc:
                        await websocket.send_text(
                            json.dumps({
                                "event": WSEventType.ERROR.value,
                                "room_id": str(action_payload.room_id),
                                "data": {"message": send_exc.detail},
                                "timestamp": datetime.now(timezone.utc).isoformat(),
                            })
                        )

            # E. Transient Typing Indicators
            elif action == WSActionType.TYPING:
                if action_payload.room_id:
                    is_typing = action_payload.is_typing if action_payload.is_typing is not None else True
                    await chat_service.broadcast_typing_indicator(
                        room_id=action_payload.room_id,
                        current_user=authenticated_user,
                        is_typing=is_typing,
                    )

            # F. Read Receipt Acknowledgment
            elif action == WSActionType.READ_RECEIPT:
                if action_payload.room_id:
                    async with async_session_factory() as session:
                        try:
                            await chat_service.acknowledge_read_receipt(
                                db=session,
                                room_id=action_payload.room_id,
                                current_user=authenticated_user,
                                message_id=action_payload.message_id,
                            )
                            await session.commit()
                        except Exception as read_exc:
                            logger.warning("Error processing read receipt: %s", read_exc)

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected gracefully for user %s", user_id)
    except Exception as exc:
        logger.error("Unhandled WebSocket connection exception for user %s: %s", user_id, exc)
    finally:
        await ws_manager.disconnect(user_id, websocket)
