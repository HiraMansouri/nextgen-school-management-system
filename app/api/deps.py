"""
NextGen School Management Platform - FastAPI Dependency Injection Hub
Provides session lifecycle management, JWT authentication extraction, and RBAC role guards.
"""

from typing import AsyncGenerator, Callable, List, Optional
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.core.config import get_settings
from app.core.security import decode_token
from app.db.session import async_session_factory
from app.models.user import User, UserRole

settings = get_settings()
security_bearer = HTTPBearer(auto_error=True)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Provides a transactional database session yielding to endpoint handlers."""
    async with async_session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extracts and validates JWT Bearer Token, fetching the authenticated User entity."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or token expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    token = credentials.credentials
    try:
        payload = decode_token(token)
        user_id_str: Optional[str] = payload.get("sub")
        token_type: Optional[str] = payload.get("type")
        if not user_id_str or token_type != "access":
            raise credentials_exception
        user_id = uuid.UUID(user_id_str)
    except (JWTError, ValueError):
        raise credentials_exception

    query = (
        select(User)
        .options(
            joinedload(User.teacher_profile),
            joinedload(User.student_profile),
            joinedload(User.parent_profile),
        )
        .where(User.id == user_id, User.is_deleted.is_(False))
    )
    result = await db.execute(query)
    user = result.scalar_one_or_none()

    if not user:
        raise credentials_exception

    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Verifies that the authenticated user account is marked active and not locked."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently inactive or suspended.",
        )
    return current_user


def require_roles(*allowed_roles: UserRole) -> Callable:
    """RBAC Guard Dependency factory enforcing specific role memberships."""
    async def role_checker(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied: Requires one of [{', '.join([r.value for r in allowed_roles])}] role.",
            )
        return current_user

    return role_checker


# Commonly used RBAC shortcuts
require_admin = require_roles(UserRole.ADMIN)
require_teacher = require_roles(UserRole.TEACHER)
require_student = require_roles(UserRole.STUDENT)
require_parent = require_roles(UserRole.PARENT)
require_teacher_or_admin = require_roles(UserRole.ADMIN, UserRole.TEACHER)
require_parent_or_admin = require_roles(UserRole.ADMIN, UserRole.PARENT)
