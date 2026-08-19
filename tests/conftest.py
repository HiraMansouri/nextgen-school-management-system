"""
NextGen School Management Platform - Automated Test Configuration & Fixture Hub
Provides isolated async database fixtures, FastAPI AsyncClient, and authenticated JWT headers.
"""

import asyncio
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import AsyncGenerator, Dict, Generator
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.config import get_settings
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models.base import Base
from app.models.user import (
    Gender,
    ParentProfile,
    ParentRelationType,
    ParentStudentRelation,
    StudentProfile,
    TeacherProfile,
    User,
    UserRole,
)

settings = get_settings()

# Use in-memory SQLite with StaticPool for fast, isolated test execution
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


@pytest.fixture(scope="session")
def event_loop() -> Generator:
    """Creates a fresh event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="function")
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    """Provisions a clean, isolated database schema per test function."""
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with TestSessionLocal() as session:
        yield session

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """FastAPI AsyncClient overriding get_db dependency with test session."""
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as async_client:
        yield async_client

    app.dependency_overrides.clear()


# ------------------------------------------------------------------------------
# Test User Fixtures & JWT Authentication Headers
# ------------------------------------------------------------------------------
@pytest_asyncio.fixture
async def admin_user(db_session: AsyncSession) -> User:
    """Creates an Admin user in test database."""
    user = User(
        id=uuid.uuid4(),
        national_code="0011111111",
        phone_number="09121111111",
        email="admin@test.com",
        first_name="مدیر",
        last_name="سیستم",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.ADMIN,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def teacher_user(db_session: AsyncSession) -> User:
    """Creates a Teacher user with linked TeacherProfile."""
    user = User(
        id=uuid.uuid4(),
        national_code="0022222222",
        phone_number="09122222222",
        email="teacher@test.com",
        first_name="علیرضا",
        last_name="احمدی",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.TEACHER,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    prof = TeacherProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        employee_id="EMP-T1",
        specialization="ریاضیات",
        hire_date=date(2020, 1, 1),
        education_degree="کارشناسی ارشد",
    )
    db_session.add(prof)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def student_user_1(db_session: AsyncSession) -> User:
    """Creates Student 1 (Amirhossein)."""
    user = User(
        id=uuid.uuid4(),
        national_code="0033333331",
        phone_number="09351111111",
        first_name="امیرحسین",
        last_name="رضایی",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.STUDENT,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    prof = StudentProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        student_number="STU-001",
        grade_level=10,
        date_of_birth=date(2008, 1, 1),
        gender=Gender.MALE,
        enrollment_date=date(2025, 9, 23),
        emergency_contact_phone="09351111111",
    )
    db_session.add(prof)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def student_user_2(db_session: AsyncSession) -> User:
    """Creates Student 2 (Unrelated Student)."""
    user = User(
        id=uuid.uuid4(),
        national_code="0033333332",
        phone_number="09352222222",
        first_name="سارا",
        last_name="کاظمی",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.STUDENT,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    prof = StudentProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        student_number="STU-002",
        grade_level=10,
        date_of_birth=date(2008, 2, 2),
        gender=Gender.FEMALE,
        enrollment_date=date(2025, 9, 23),
        emergency_contact_phone="09352222222",
    )
    db_session.add(prof)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest_asyncio.fixture
async def parent_user(db_session: AsyncSession, student_user_1: User) -> User:
    """Creates a Parent user legally linked only to Student 1."""
    user = User(
        id=uuid.uuid4(),
        national_code="0044444444",
        phone_number="09124444444",
        first_name="علی",
        last_name="رضایی",
        hashed_password=get_password_hash("Password123!"),
        role=UserRole.PARENT,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    parent_prof = ParentProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        occupation="مهندس",
        home_address="تهران",
    )
    db_session.add(parent_prof)
    await db_session.flush()

    # Link to student 1
    stu1_prof = (await db_session.execute(
        select(StudentProfile).where(StudentProfile.user_id == student_user_1.id)
    )).scalar_one()

    relation = ParentStudentRelation(
        id=uuid.uuid4(),
        parent_id=parent_prof.id,
        student_id=stu1_prof.id,
        relation_type=ParentRelationType.FATHER,
        is_primary_contact=True,
        has_legal_custody=True,
        can_pickup=True,
    )
    db_session.add(relation)
    await db_session.commit()
    await db_session.refresh(user)
    return user


# ------------------------------------------------------------------------------
# Authorization Headers Fixtures
# ------------------------------------------------------------------------------
@pytest.fixture
def admin_headers(admin_user: User) -> Dict[str, str]:
    token, _ = create_access_token(subject=admin_user.id, role=admin_user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def teacher_headers(teacher_user: User) -> Dict[str, str]:
    token, _ = create_access_token(subject=teacher_user.id, role=teacher_user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def student_headers(student_user_1: User) -> Dict[str, str]:
    token, _ = create_access_token(subject=student_user_1.id, role=student_user_1.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def parent_headers(parent_user: User) -> Dict[str, str]:
    token, _ = create_access_token(subject=parent_user.id, role=parent_user.role.value)
    return {"Authorization": f"Bearer {token}"}
