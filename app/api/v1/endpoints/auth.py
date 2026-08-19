"""
NextGen School Management Platform - Authentication & Token Lifecycle Endpoints
Argon2id login verification, Single-Use Refresh Token Rotation (RTR), and session revocation.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from jose import JWTError
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user, get_db
from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models.base import utc_now
from app.models.token import RefreshToken
from app.models.user import User

settings = get_settings()
router = APIRouter(prefix="/auth", tags=["Authentication & Tokens"])


class LoginRequest(BaseModel):
    identifier: str = Field(..., description="National code, phone number, or email")
    password: str = Field(..., min_length=8)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user_id: uuid.UUID
    role: str
    full_name: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(..., description="Active Refresh Token for Single-Use Rotation")


@router.post("/login", response_model=TokenResponse, status_code=status.HTTP_200_OK)
async def login(
    payload: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    """Authenticates user with identifier (national code/phone/email) and issues token pair."""
    identifier = payload.identifier.strip()
    query = select(User).where(
        (User.national_code == identifier) | (User.phone_number == identifier) | (User.email == identifier),
        User.is_deleted.is_(False),
    )
    result = await db.execute(query)
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/password or account inactive.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Brute-force lockout check
    now = utc_now()
    if user.locked_until and user.locked_until > now:
        remaining = int((user.locked_until - now).total_seconds())
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Account locked due to excessive failed attempts. Try again in {remaining}s.",
        )

    if not verify_password(payload.password, user.hashed_password):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= 5:
            user.locked_until = now + timedelta(minutes=15)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Reset failed attempts
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now

    # Issue token pair
    access_token, access_exp = create_access_token(subject=user.id, role=user.role.value)
    refresh_token_str, refresh_jti, refresh_exp = create_refresh_token(subject=user.id, role=user.role.value)

    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent", "")[:500]

    db_token = RefreshToken(
        user_id=user.id,
        token_jti=refresh_jti,
        expires_at=refresh_exp,
        is_revoked=False,
        ip_address=client_ip,
        user_agent=user_agent,
    )
    db.add(db_token)
    await db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token_str,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user_id=user.id,
        role=user.role.value,
        full_name=f"{user.first_name} {user.last_name}",
    )


@router.post("/refresh", response_model=TokenResponse, status_code=status.HTTP_200_OK)
async def refresh_tokens(
    payload: RefreshTokenRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    """Enforces Single-Use Refresh Token Rotation (RTR). Detects reuse and purges breached sessions."""
    unauthorized_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid, expired, or revoked refresh token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        token_data = decode_token(payload.refresh_token)
        user_id_str = token_data.get("sub")
        token_jti = token_data.get("jti")
        token_type = token_data.get("type")
        if not user_id_str or not token_jti or token_type != "refresh":
            raise unauthorized_exception
    except JWTError:
        raise unauthorized_exception

    query = select(RefreshToken).where(RefreshToken.token_jti == token_jti)
    result = await db.execute(query)
    stored_token = result.scalar_one_or_none()

    if not stored_token:
        raise unauthorized_exception

    # Zero-trust breach detection: If token was already revoked, purge all user sessions!
    if stored_token.is_revoked:
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == stored_token.user_id, RefreshToken.is_revoked.is_(False))
            .values(is_revoked=True, revoked_at=utc_now())
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Security breach alert: Revoked refresh token reuse detected. All sessions terminated.",
        )

    # Expiration check
    if stored_token.expires_at < utc_now():
        stored_token.revoke()
        await db.commit()
        raise unauthorized_exception

    # Check user validity
    user_res = await db.execute(
        select(User).where(User.id == stored_token.user_id, User.is_deleted.is_(False), User.is_active.is_(True))
    )
    user = user_res.scalar_one_or_none()
    if not user:
        raise unauthorized_exception

    # Revoke old refresh token
    stored_token.revoke()

    # Issue fresh token pair
    new_access, access_exp = create_access_token(subject=user.id, role=user.role.value)
    new_refresh, new_jti, refresh_exp = create_refresh_token(subject=user.id, role=user.role.value)

    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent", "")[:500]

    new_db_token = RefreshToken(
        user_id=user.id,
        token_jti=new_jti,
        expires_at=refresh_exp,
        is_revoked=False,
        ip_address=client_ip,
        user_agent=user_agent,
    )
    db.add(new_db_token)
    await db.commit()

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user_id=user.id,
        role=user.role.value,
        full_name=f"{user.first_name} {user.last_name}",
    )
