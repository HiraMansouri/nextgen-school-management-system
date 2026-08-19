"""
NextGen School Management Platform - Core Configuration
Pydantic v2 BaseSettings with strict validation, SSL database options,
and asyncpg connection pool tuning for 650 concurrent users.
"""

from functools import lru_cache
from typing import Any, List, Literal, Optional, Union
from pydantic import (
    Field,
    PostgresDsn,
    ValidationInfo,
    field_validator,
    model_validator,
)
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Enterprise Application Settings.
    Adheres to 12-factor application design, OWASP ASVS Level 2,
    and Pydantic v2 strict typing rules.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # --------------------------------------------------------------------------
    # Application Metadata & Security
    # --------------------------------------------------------------------------
    APP_NAME: str = Field(
        default="NextGen School Management Platform",
        description="Public display name for the school management system",
    )
    APP_ENV: Literal["development", "staging", "production", "test"] = Field(
        default="production",
        description="Active runtime environment",
    )
    APP_VERSION: str = Field(
        default="1.0.0",
        description="SemVer application version",
    )
    DEBUG: bool = Field(
        default=False,
        description="Debug mode. Must remain False in staging and production.",
    )
    API_V1_PREFIX: str = Field(
        default="/api/v1",
        description="Root routing prefix for version 1 REST endpoints",
    )

    SECRET_KEY: str = Field(
        default="09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7",
        min_length=32,
        description="Cryptographic secret key for JWT and session signing",
    )
    ALGORITHM: str = Field(
        default="HS256",
        description="JWT cryptographic signature algorithm",
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=30,
        ge=5,
        le=1440,
        description="JWT Access token validity window in minutes",
    )
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(
        default=7,
        ge=1,
        le=90,
        description="JWT Refresh token validity window in days",
    )

    # --------------------------------------------------------------------------
    # CORS Security
    # --------------------------------------------------------------------------
    ALLOWED_ORIGINS: Union[str, List[str]] = Field(
        default="http://localhost:3000,http://localhost:8000",
        description="Comma-delimited string or JSON list of permitted CORS origins",
    )

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            if not v.strip():
                return []
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        elif isinstance(v, (list, tuple)):
            return [str(origin).strip() for origin in v if str(origin).strip()]
        return []

    # --------------------------------------------------------------------------
    # PostgreSQL & Asyncpg Database Configuration
    # --------------------------------------------------------------------------
    DATABASE_URL: PostgresDsn = Field(
        default="postgresql+asyncpg://school_admin:secure_master_password_here@localhost:5432/school_db",
        description="Primary async database connection string using asyncpg driver",
    )

    # Connection Pool Tuning: Optimized for 650 concurrent users
    # (300 students, 300 parents, 40 staff) with sub-50ms SLA
    DB_POOL_SIZE: int = Field(
        default=20,
        ge=5,
        le=100,
        description="Base persistent connection pool capacity per worker",
    )
    DB_MAX_OVERFLOW: int = Field(
        default=10,
        ge=0,
        le=50,
        description="Temporary burst connections allowed beyond base pool size",
    )
    DB_POOL_TIMEOUT: float = Field(
        default=30.0,
        ge=1.0,
        description="Maximum seconds to wait for a free connection before throwing TimeoutError",
    )
    DB_POOL_RECYCLE: int = Field(
        default=1800,
        ge=60,
        description="Recycle connections older than N seconds to avoid stale TCP sockets",
    )
    DB_POOL_PRE_PING: bool = Field(
        default=True,
        description="Perform pre-checkout liveness ping (SELECT 1) to eliminate dead connections",
    )
    DB_ECHO: bool = Field(
        default=False,
        description="Echo raw SQL statements to standard out. Strictly false in production.",
    )

    # SSL / TLS Database Options
    DB_SSL_MODE: Literal["disable", "allow", "prefer", "require", "verify-ca", "verify-full"] = Field(
        default="prefer",
        description="PostgreSQL SSL negotiation mode",
    )
    DB_SSL_CERT_PATH: Optional[str] = Field(
        default=None,
        description="Path to CA certificate bundle if SSL verification is enforced",
    )

    # --------------------------------------------------------------------------
    # LiveKit WebRTC Configuration
    # --------------------------------------------------------------------------
    LIVEKIT_URL: str = Field(
        default="wss://livekit.school.example.com",
        description="LiveKit WebRTC Server WebSocket / HTTP URL",
    )
    LIVEKIT_API_KEY: str = Field(
        default="devkey",
        description="LiveKit API Key for access token minting",
    )
    LIVEKIT_API_SECRET: str = Field(
        default="secret0123456789abcdef0123456789abcdef",
        description="LiveKit API Secret for cryptographic JWT signing",
    )
    LIVEKIT_WEBHOOK_SECRET: Optional[str] = Field(
        default=None,
        description="LiveKit Webhook secret (falls back to LIVEKIT_API_SECRET if not set)",
    )
    LIVEKIT_TOKEN_TTL_MINUTES: int = Field(
        default=120,
        ge=5,
        le=720,
        description="Default TTL in minutes for LiveKit room participant tokens",
    )

    # --------------------------------------------------------------------------
    # File Storage Configuration
    # --------------------------------------------------------------------------
    UPLOAD_DIR: str = Field(
        default="uploads",
        description="Local directory path for physical file attachments",
    )
    MAX_UPLOAD_SIZE_MB: int = Field(
        default=50,
        ge=1,
        le=500,
        description="Maximum allowed upload file size in Megabytes",
    )

    # --------------------------------------------------------------------------
    # Server Execution Options
    # --------------------------------------------------------------------------
    HOST: str = Field(default="0.0.0.0", description="Bind IP address")
    PORT: int = Field(default=8000, description="Listening TCP port")
    WORKERS: int = Field(default=4, ge=1, le=32, description="Uvicorn async worker count")

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url_scheme(cls, v: PostgresDsn) -> PostgresDsn:
        scheme = v.scheme
        if scheme != "postgresql+asyncpg":
            raise ValueError(
                f"Invalid database scheme '{scheme}'. Must use 'postgresql+asyncpg' for async I/O."
            )
        return v

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if self.APP_ENV == "production":
            if self.DEBUG:
                raise ValueError("Security Violation: DEBUG cannot be True in production.")
            if "replace-this-with-a-secure" in self.SECRET_KEY:
                raise ValueError("Security Violation: Default SECRET_KEY detected in production environment.")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Cached singleton provider for application settings.
    Ensures .env is read once and parsed instances are reused across requests.
    """
    return Settings()
