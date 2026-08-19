"""
NextGen School Management Platform - LiveKit WebRTC & Online Classroom Endpoints
RESTful API for Virtual Class scheduling, WebRTC token minting, Zero-Trust participant
admission, session lifecycle controls, and cryptographically verified LiveKit webhook telemetry.
"""

import logging
from typing import Any, Dict, List, Optional
import uuid

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Header,
    Request,
    status,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user, get_db
from app.core.livekit import livekit_webhook_receiver
from app.models.user import User, UserRole
from app.schemas.online_class import (
    JoinTokenResponse,
    OnlineClassParticipantLogRead,
    OnlineClassSessionCreate,
    OnlineClassSessionDetailRead,
    OnlineClassSessionRead,
)
from app.services.online_class_service import online_class_service

logger = logging.getLogger("app.api.v1.endpoints.online_classes")

router = APIRouter()


# ==============================================================================
# 1. SESSION DISCOVERY & SCHEDULING
# ==============================================================================
@router.post(
    "/sessions",
    response_model=OnlineClassSessionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Schedule Virtual Classroom Session",
    description="Provisions a scheduled LiveKit WebRTC session linked to a Course Offering and Classroom section.",
)
async def schedule_online_class_session(
    payload: OnlineClassSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> OnlineClassSessionRead:
    """Schedules a new virtual classroom session."""
    return await online_class_service.create_online_session(
        db=db,
        payload=payload,
        current_user=current_user,
    )


@router.get(
    "/my-active",
    response_model=List[OnlineClassSessionRead],
    summary="List My Active & Upcoming Online Classes",
    description="Returns all LIVE and upcoming SCHEDULED virtual sessions filtered by current user's role and enrollments.",
)
async def get_my_active_online_classes(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[OnlineClassSessionRead]:
    """Retrieves active virtual classroom sessions."""
    return await online_class_service.get_user_active_sessions(
        db=db,
        current_user=current_user,
    )


@router.get(
    "/sessions/{session_id}",
    response_model=OnlineClassSessionDetailRead,
    summary="Get Online Class Session Details",
    description="Retrieves full session metadata, course information, teacher profile, and active participant logs.",
)
async def get_online_class_session_details(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> OnlineClassSessionDetailRead:
    """Retrieves session details and participant history."""
    return await online_class_service.get_session_detail(
        db=db,
        session_id=session_id,
        current_user=current_user,
    )


# ==============================================================================
# 2. WEBRTC STREAM LIFECYCLE & TOKEN MINTING
# ==============================================================================
@router.post(
    "/sessions/{session_id}/start",
    response_model=JoinTokenResponse,
    summary="Start Session & Mint Host WebRTC Token",
    description="Transitions session state to LIVE and mints an administrative Host WebRTC token with publishing grants.",
)
async def start_online_class_session(
    session_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> JoinTokenResponse:
    """Host Teacher initiates the live classroom broadcast."""
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    return await online_class_service.start_online_session(
        db=db,
        session_id=session_id,
        current_user=current_user,
        client_ip=client_ip,
        user_agent=user_agent,
    )


@router.post(
    "/sessions/{session_id}/join",
    response_model=JoinTokenResponse,
    summary="Join Live Session & Mint Participant Token",
    description="Validates student enrollment in the classroom section and issues a time-bound, restricted participant WebRTC token.",
)
async def join_online_class_session(
    session_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> JoinTokenResponse:
    """Student or spectator joins an active LIVE virtual classroom session."""
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    return await online_class_service.generate_join_token(
        db=db,
        session_id=session_id,
        current_user=current_user,
        client_ip=client_ip,
        user_agent=user_agent,
    )


@router.post(
    "/sessions/{session_id}/end",
    response_model=OnlineClassSessionDetailRead,
    summary="End Online Classroom Session",
    description="Concludes the live stream, archives participant duration metrics, and updates status to ENDED.",
)
async def end_online_class_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> OnlineClassSessionDetailRead:
    """Terminates a live virtual classroom session."""
    return await online_class_service.end_online_session(
        db=db,
        session_id=session_id,
        current_user=current_user,
    )


@router.get(
    "/sessions/{session_id}/participants",
    response_model=List[OnlineClassParticipantLogRead],
    summary="Get Session Attendance & Telemetry Logs",
    description="Returns detailed entry/exit timestamps and active engagement minutes for all attendees.",
)
async def get_session_participant_logs(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[OnlineClassParticipantLogRead]:
    """Retrieves attendee logs and durations for a virtual classroom session."""
    return await online_class_service.get_session_participant_logs(
        db=db,
        session_id=session_id,
        current_user=current_user,
    )


# ==============================================================================
# 3. LIVEKIT SERVER WEBHOOK INGESTION
# ==============================================================================
@router.post(
    "/webhooks/livekit",
    summary="Ingest LiveKit WebRTC Server Telemetry Webhooks",
    description="Cryptographically verifies LiveKit Authorization headers and synchronizes room/participant lifecycle events.",
)
async def livekit_webhook_endpoint(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """
    Validates LiveKit webhook signature and ingests telemetry events:
    - room_started
    - room_finished
    - participant_joined
    - participant_left
    """
    # 1. Cryptographic Signature Verification
    event_payload = await livekit_webhook_receiver.validate_and_parse(request)

    # 2. Synchronize Session & Attendance State
    result = await online_class_service.process_livekit_webhook(
        db=db,
        event_payload=event_payload,
    )

    return result
