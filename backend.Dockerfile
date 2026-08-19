# ==============================================================================
# Stage 1: Build & Dependencies Compilation
# ==============================================================================
FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /build

# Install essential compilation toolchains for C extensions (asyncpg, argon2-cffi, etc.)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    gcc \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency requirements
COPY requirements.txt* ./

# If requirements.txt is absent, install standard enterprise dependencies directly
RUN if [ -f requirements.txt ]; then \
        pip wheel --no-cache-dir --no-deps --wheel-dir /build/wheels -r requirements.txt; \
    else \
        pip wheel --no-cache-dir --wheel-dir /build/wheels \
            fastapi==0.115.6 \
            uvicorn[standard]==0.34.0 \
            gunicorn==23.0.0 \
            sqlalchemy==2.0.36 \
            asyncpg==0.30.0 \
            pydantic==2.10.4 \
            pydantic-settings==2.7.0 \
            alembic==1.14.0 \
            python-jose[cryptography]==3.3.0 \
            passlib[argon2,bcrypt]==1.7.4 \
            argon2-cffi==23.1.0 \
            python-multipart==0.0.20 \
            httpx==0.28.1 \
            aiofiles==24.1.0 \
            livekit-api==0.8.0; \
    fi

# ==============================================================================
# Stage 2: Final Minimal Runtime Image
# ==============================================================================
FROM python:3.11-slim AS runner

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_ENV=production \
    PORT=8000 \
    HOST=0.0.0.0 \
    PYTHONPATH=/app

WORKDIR /app

# Install minimal runtime shared libraries (libpq for postgresql client)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root application user and group (OWASP ASVS 4.0 Compliance)
RUN groupadd -g 1001 appgroup && \
    useradd -u 1001 -g appgroup -s /bin/bash -m appuser

# Install pre-compiled wheels from builder stage
COPY --from=builder /build/wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels

# Copy application source code and migration scripts
COPY --chown=appuser:appgroup app /app/app
COPY --chown=appuser:appgroup alembic.ini* /app/
COPY --chown=appuser:appgroup migrations* /app/migrations

# Create and grant ownership for physical upload storage directory
RUN mkdir -p /app/uploads && \
    chown -R appuser:appgroup /app/uploads && \
    chmod 750 /app/uploads

# Switch to unprivileged execution user
USER appuser

# Expose internal backend port
EXPOSE 8000

# Health check configuration
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')" || exit 1

# Execute high-throughput async Uvicorn server with Gunicorn process manager
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4", "--log-level", "info"]
