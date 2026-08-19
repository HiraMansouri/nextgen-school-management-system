"""
NextGen School Management Platform - Alembic Async Migrations Environment
Configured for asynchronous schema migrations with asyncpg and SQLAlchemy 2.0 Base metadata.
"""

import asyncio
from logging.config import fileConfig
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config
from alembic import context

# Import Application Base Metadata and all entity models
from app.core.config import get_settings
from app.models.base import Base
import app.models.user  # Ensures user models register in Base.metadata
import app.models.token  # Ensures refresh token models register in Base.metadata
import app.models.academic  # Ensures academic years, classrooms, subjects, enrollments register in Base.metadata
import app.models.schedule  # Ensures schedule slots, overrides, and notifications register in Base.metadata
import app.models.assignment  # Ensures assignments and submissions register in Base.metadata
import app.models.attendance_discipline  # Ensures attendance records and disciplinary records register in Base.metadata
import app.models.assessment  # Ensures exams, submissions, grades, and report cards register in Base.metadata
import app.models.chat  # Ensures chat rooms, members, and messages register in Base.metadata
import app.models.online_class  # Ensures online class sessions and participant logs register in Base.metadata


# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Set dynamic SQLAlchemy URL from pydantic-settings
app_settings = get_settings()
config.set_main_option("sqlalchemy.url", str(app_settings.DATABASE_URL))

# Target metadata for 'autogenerate' support
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.
    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well. By skipping the Engine creation
    we don't even need a DBAPI to be available.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    """Executes database migrations within a synchronous connection context."""
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """Runs migrations asynchronously using asyncpg driver."""
    configuration = config.get_section(config.config_ini_section) or {}
    configuration["sqlalchemy.url"] = str(app_settings.DATABASE_URL)

    connectable = async_engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode using asyncio event loop."""
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
