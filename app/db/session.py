"""
NextGen School Management Platform - Async Database Session & Engine
SQLAlchemy 2.0 Asyncio session factory, connection pool tuning,
context-managed dependencies, and lifecycle management.
"""

import logging
import ssl
from typing import AsyncGenerator, Optional
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.core.config import get_settings

logger = logging.getLogger("app.db.session")
settings = get_settings()

# ------------------------------------------------------------------------------
# SSL Context Configuration for Asyncpg
# ------------------------------------------------------------------------------
def create_ssl_context() -> Optional[ssl.SSLContext]:
    """Builds and validates SSL context for encrypted PostgreSQL communication."""
    if settings.DB_SSL_MODE in ("require", "verify-ca", "verify-full"):
        ctx = ssl.create_default_context(
            cafile=settings.DB_SSL_CERT_PATH if settings.DB_SSL_CERT_PATH else None
        )
        if settings.DB_SSL_MODE == "require":
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
        elif settings.DB_SSL_MODE == "verify-ca":
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_REQUIRED
        elif settings.DB_SSL_MODE == "verify-full":
            ctx.check_hostname = True
            ctx.verify_mode = ssl.CERT_REQUIRED
        return ctx
    return None


# ------------------------------------------------------------------------------
# Asyncpg Connect Arguments & Engine Factory
# ------------------------------------------------------------------------------
ssl_ctx = create_ssl_context()
connect_args: dict = {
    "command_timeout": 60,
    "server_settings": {
        "application_name": f"{settings.APP_NAME}-backend",
        "timezone": "UTC",
    },
}

if ssl_ctx is not None:
    connect_args["ssl"] = ssl_ctx

engine: AsyncEngine = create_async_engine(
    str(settings.DATABASE_URL),
    echo=settings.DB_ECHO,
    future=True,
    # Pool Tuning Settings (Supporting 650 concurrent users, sub-50ms query SLA)
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    pool_timeout=settings.DB_POOL_TIMEOUT,
    pool_recycle=settings.DB_POOL_RECYCLE,
    pool_pre_ping=settings.DB_POOL_PRE_PING,
    connect_args=connect_args,
)

# Async Session Factory
AsyncSessionLocal: async_sessionmaker[AsyncSession] = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)
async_session_factory = AsyncSessionLocal


# ------------------------------------------------------------------------------
# FastAPI Context-Managed Dependency
# ------------------------------------------------------------------------------
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Yields an active AsyncSession within an automatic transaction boundary.
    Rolls back transaction on unhandled exception and safely releases
    the connection back to the connection pool.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ------------------------------------------------------------------------------
# Database Health & Engine Lifecycle Handlers
# ------------------------------------------------------------------------------
async def check_database_connection() -> dict:
    """
    Executes a lightweight query (SELECT 1) and returns pool diagnostics.
    Used by the FastAPI lifespan startup check and readiness probes.
    """
    try:
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT 1 AS liveness_probe;"))
            row = result.scalar()
            if row != 1:
                raise ConnectionError("Database liveness probe returned invalid value")

        pool_stats = {
            "status": "healthy",
            "database": "PostgreSQL 16+",
            "driver": "asyncpg",
            "pool_size": settings.DB_POOL_SIZE,
            "max_overflow": settings.DB_MAX_OVERFLOW,
            "checked_out_connections": engine.pool.checkedout(),
            "available_connections": engine.pool.size() - engine.pool.checkedout(),
            "overflow_connections": engine.pool.overflow(),
        }
        logger.info("Database connection established successfully: %s", pool_stats)
        return pool_stats
    except Exception as exc:
        logger.error("Critical: Database connection failed during health probe: %s", exc)
        raise ConnectionError(f"Database connection error: {str(exc)}") from exc


async def close_db_engine() -> None:
    """Gracefully flushes and closes all connections in the pool upon shutdown."""
    logger.info("Disposing asyncpg connection pool and closing engine...")
    await engine.dispose()
    logger.info("Asyncpg engine successfully closed.")
