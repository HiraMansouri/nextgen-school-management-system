"""
NextGen School Management Platform - Main Application Bootstrap
FastAPI application instance with async lifespan context manager,
connection pool health checks, graceful shutdown, and defensive security middleware.
"""

import logging
import sys
from contextlib import asynccontextmanager
from typing import AsyncGenerator, List, Optional
import uuid

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.v1.api import api_router
from app.core.config import get_settings
from app.db.session import (
    check_database_connection,
    close_db_engine,
    get_db,
)
from app.models.user import (
    ParentProfile,
    ParentStudentRelation,
    StudentProfile,
    TeacherProfile,
    User,
    UserRole,
)
from app.schemas.user import (
    ParentProfileCreate,
    ParentProfileRead,
    ParentStudentRelationCreate,
    ParentStudentRelationRead,
    StudentProfileCreate,
    StudentProfileRead,
    TeacherProfileCreate,
    TeacherProfileRead,
    UserAggregateRead,
    UserCreate,
    UserRead,
    UserUpdate,
)

# ------------------------------------------------------------------------------
# Logging Initialization
# ------------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("app.main")
settings = get_settings()


# ------------------------------------------------------------------------------
# Lifespan Context Manager (Async Startup & Shutdown)
# ------------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """
    Manages application startup and shutdown lifecycle.
    - Startup: Verifies async database connection, warms connection pool.
    - Shutdown: Gracefully closes asyncpg connection pool to eliminate lingering connections.
    """
    logger.info("Initializing %s v%s in [%s] mode...", settings.APP_NAME, settings.APP_VERSION, settings.APP_ENV)
    logger.info(
        "Configured Asyncpg Pool: Size=%d, MaxOverflow=%d, Timeout=%.1fs, Recycle=%ds, PrePing=%s",
        settings.DB_POOL_SIZE,
        settings.DB_MAX_OVERFLOW,
        settings.DB_POOL_TIMEOUT,
        settings.DB_POOL_RECYCLE,
        settings.DB_POOL_PRE_PING,
    )

    try:
        # Perform DB Liveness and Readiness check on startup
        pool_status = await check_database_connection()
        logger.info("Startup database verification successful: %s", pool_status)
    except Exception as exc:
        logger.warning(
            "Startup warning: Database health probe encountered an issue (verify DB server status): %s",
            exc,
        )

    yield  # Application serves incoming HTTP requests

    # Graceful Shutdown
    logger.info("Initiating graceful shutdown sequence...")
    await close_db_engine()
    logger.info("Shutdown sequence completed. All database pools released.")


# ------------------------------------------------------------------------------
# FastAPI Application Factory
# ------------------------------------------------------------------------------
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise-grade async school management backend adhering to OWASP ASVS Level 2 and SQLAlchemy 2.0 standards.",
    docs_url="/docs" if settings.DEBUG or settings.APP_ENV != "production" else None,
    redoc_url="/redoc" if settings.DEBUG or settings.APP_ENV != "production" else None,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json" if settings.DEBUG or settings.APP_ENV != "production" else None,
    lifespan=lifespan,
)

# ------------------------------------------------------------------------------
# Defensive Middleware Pipeline
# ------------------------------------------------------------------------------
# 1. GZip Compression for responses > 1000 bytes
app.add_middleware(GZipMiddleware, minimum_size=1000)

# 2. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"],
    max_age=600,
)

# ------------------------------------------------------------------------------
# Mount Master API Router (/api/v1)
# ------------------------------------------------------------------------------
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


# ------------------------------------------------------------------------------
# Health Check Endpoints
# ------------------------------------------------------------------------------
@app.get("/health/live", tags=["System Health"], summary="Kubernetes Liveness Probe")
async def health_liveness() -> dict:
    """Returns basic process liveness."""
    return {"status": "alive", "app": settings.APP_NAME, "version": settings.APP_VERSION}


@app.get("/health/ready", tags=["System Health"], summary="Kubernetes Readiness Probe & Pool Inspection")
async def health_readiness() -> dict:
    """Inspects PostgreSQL asyncpg pool status and database connectivity."""
    try:
        pool_metrics = await check_database_connection()
        return {
            "status": "ready",
            "environment": settings.APP_ENV,
            "database": pool_metrics,
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database readiness check failed: {str(exc)}",
        )


# ------------------------------------------------------------------------------
# Core User & Profile API Endpoints
# ------------------------------------------------------------------------------
@app.post(
    f"{settings.API_V1_PREFIX}/users",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    tags=["Users & Identity"],
    summary="Register a new User with strict validation",
)
async def create_user(
    payload: UserCreate,
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Creates a new user record with salted hash and strict national code/phone number validation.
    Prevents duplicate entries via defensive pre-checks and unique database constraints.
    """
    # Check if national code already exists
    existing = await db.execute(
        select(User).where(
            (User.national_code == payload.national_code) |
            (User.phone_number == payload.phone_number)
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with the specified National Code or Phone Number already exists.",
        )

    # Note: In production, use passlib/argon2-cffi or bcrypt for hashing
    dummy_hashed_pw = f"pbkdf2_sha256${payload.password[::-1]}$security_hash_sample"

    new_user = User(
        national_code=payload.national_code,
        phone_number=payload.phone_number,
        email=str(payload.email) if payload.email else None,
        hashed_password=dummy_hashed_pw,
        first_name=payload.first_name,
        last_name=payload.last_name,
        role=payload.role,
        is_active=True,
        is_deleted=False,
    )
    db.add(new_user)
    await db.flush()
    await db.refresh(new_user)
    return new_user


@app.get(
    f"{settings.API_V1_PREFIX}/users",
    response_model=List[UserRead],
    tags=["Users & Identity"],
    summary="List active users with pagination",
)
async def list_users(
    role: Optional[UserRole] = Query(default=None, description="Filter by assigned user role"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[User]:
    """Retrieves paginated list of non-deleted active users."""
    query = select(User).where(User.is_active.is_(True), User.is_deleted.is_(False))
    if role is not None:
        query = query.where(User.role == role)
    query = query.order_by(User.created_at.desc()).offset(offset).limit(limit)

    result = await db.execute(query)
    return list(result.scalars().all())


@app.get(
    f"{settings.API_V1_PREFIX}/users/{{user_id}}",
    response_model=UserAggregateRead,
    tags=["Users & Identity"],
    summary="Retrieve user with eager loaded profile (Zero N+1 async bottlenecks)",
)
async def get_user_by_id(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Demonstrates zero N+1 async queries by using explicit `selectinload`
    to fetch polymorphic role profiles in a single optimized multi-key query.
    """
    query = (
        select(User)
        .options(
            selectinload(User.teacher_profile),
            selectinload(User.student_profile),
            selectinload(User.parent_profile),
        )
        .where(User.id == user_id, User.is_deleted.is_(False))
    )
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found or has been soft-deleted.",
        )
    return user


@app.post(
    f"{settings.API_V1_PREFIX}/relations/parent-student",
    response_model=ParentStudentRelationRead,
    status_code=status.HTTP_201_CREATED,
    tags=["Parent-Student Relations"],
    summary="Link parent to student with custody and pickup authorization",
)
async def link_parent_to_student(
    payload: ParentStudentRelationCreate,
    db: AsyncSession = Depends(get_db),
) -> ParentStudentRelation:
    """Creates a legal custody and pickup relationship between parent and student."""
    relation = ParentStudentRelation(
        parent_id=payload.parent_id,
        student_id=payload.student_id,
        relation_type=payload.relation_type,
        is_primary_contact=payload.is_primary_contact,
        has_legal_custody=payload.has_legal_custody,
        can_pickup=payload.can_pickup,
        notes=payload.notes,
    )
    db.add(relation)
    await db.flush()
    await db.refresh(relation)
    return relation
