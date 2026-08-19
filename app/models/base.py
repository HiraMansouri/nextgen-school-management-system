"""
NextGen School Management Platform - Base SQLAlchemy 2.0 Model
Defensive abstract base model with UUIDv4 primary keys, UTC audit timestamps,
soft-delete mechanics, and active status tracking.
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, declared_attr, mapped_column


def utc_now() -> datetime:
    """Returns timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    """Declarative root class for all SQLAlchemy 2.0 database entities."""
    pass


class BaseModel(Base):
    """
    Abstract entity base class enforcing:
    1. Cryptographic UUIDv4 Primary Keys (mitigates ID enumeration/OWASP Broken Object Level Auth).
    2. UTC Timestamptz Audit Tracking (created_at, updated_at).
    3. Defensive soft-delete (`is_deleted`) and status indexing (`is_active`).
    4. Explicit snake_case table name auto-generation.
    """

    __abstract__ = True

    @declared_attr.directive
    def __tablename__(cls) -> str:
        """Derives pluralized snake_case table names from class name."""
        name = cls.__name__
        # Convert CamelCase to snake_case
        snake = "".join(["_" + c.lower() if c.isupper() and i > 0 else c.lower() for i, c in enumerate(name)])
        if snake.endswith("y") and not snake.endswith(("ay", "ey", "iy", "oy", "uy")):
            return snake[:-1] + "ies"
        elif snake.endswith(("s", "x", "z", "ch", "sh")):
            return snake + "es"
        return snake + "s"

    # UUID Primary Key (Client & Server generated to support distributed inserts)
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        index=True,
        doc="Cryptographic UUIDv4 identifier preventing sequential ID enumeration",
    )

    # Audit Timestamps in UTC with timezone=True
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        server_default=func.now(),
        nullable=False,
        doc="Timestamp of record creation in UTC",
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        server_default=func.now(),
        onupdate=utc_now,
        nullable=False,
        doc="Timestamp of last update in UTC",
    )

    # Defensive Status Flags
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        index=True,
        doc="Flag indicating if the record is currently operational",
    )

    is_deleted: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        doc="Soft-delete flag preserving referential history and audit trails",
    )

    def soft_delete(self) -> None:
        """Marks the record as soft-deleted and inactive."""
        self.is_deleted = True
        self.is_active = False
        self.updated_at = utc_now()

    def restore(self) -> None:
        """Restores a soft-deleted record back to active state."""
        self.is_deleted = False
        self.is_active = True
        self.updated_at = utc_now()
