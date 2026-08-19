"""
NextGen School Management Platform - Refresh Token Model for RTR
Tracks cryptographically random JTI identifiers for Single-Use Refresh Token Rotation.
"""

from datetime import datetime
from typing import Optional
import uuid

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel, utc_now


class RefreshToken(BaseModel):
    """
    Refresh Token Session Entity enforcing Single-Use Refresh Token Rotation (RTR).
    Any reuse of a revoked JTI triggers an immediate zero-trust global session purge.
    """

    __tablename__ = "refresh_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        doc="User identity owning this refresh token session",
    )
    token_jti: Mapped[str] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=False,
        doc="Unique cryptographic JWT ID (JTI claim) for rotation tracking",
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        doc="Expiration timestamp of the refresh token",
    )
    is_revoked: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Revocation status flag (set upon rotation or logout)",
    )
    revoked_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        doc="Timestamp when this token was consumed / revoked",
    )
    ip_address: Mapped[Optional[str]] = mapped_column(
        String(45),
        nullable=True,
        doc="Client IP address that requested or rotated the token",
    )
    user_agent: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
        doc="Client user-agent string for session auditing",
    )

    # Inverted relationship
    user: Mapped["app.models.user.User"] = relationship(
        "User",
        lazy="raise",
    )

    __table_args__ = (
        Index("ix_refresh_tokens_user_revoked", "user_id", "is_revoked"),
        Index("ix_refresh_tokens_jti_revoked", "token_jti", "is_revoked"),
    )

    def revoke(self) -> None:
        """Marks token as revoked and records audit timestamp."""
        self.is_revoked = True
        self.revoked_at = utc_now()
