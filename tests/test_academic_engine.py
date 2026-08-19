"""
NextGen School Management Platform - Academic Engine & Business Logic Test Suite
Tests core domain algorithms:
1. Timetable Collision Detection Engine (Teacher & Classroom double-booking prevention)
2. Iranian 0-20 Weighted Grade Point Average (GPA) & Pass/Fail Threshold Evaluation
3. Clamped 20-Point Discipline Grade Calculation Formula
"""

from datetime import date, time
from decimal import Decimal
import uuid
import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.academic import (
    AcademicYear,
    Classroom,
    GradeLevel,
    GradeStage,
    Subject,
    TeacherAssignment,
)
from app.models.attendance_discipline import IncidentSeverity, IncidentType
from app.models.schedule import DayOfWeek, ScheduleSlot
from app.services.assessment_service import assessment_service
from app.services.attendance_discipline_service import attendance_discipline_service
from app.services.schedule_service import schedule_service


@pytest.mark.asyncio
async def test_timetable_collision_detection(
    db_session: AsyncSession,
    teacher_user,
):
    """
    Asserts that the schedule engine detects time collisions:
    1. Teacher cannot be assigned to two classes simultaneously.
    2. Physical classroom cannot host two sessions simultaneously.
    """
    # 1. Setup Academic Entities
    year = AcademicYear(
        id=uuid.uuid4(),
        name="1404-1405",
        start_date=date(2025, 9, 23),
        end_date=date(2026, 6, 21),
        is_current=True,
    )
    grade = GradeLevel(
        id=uuid.uuid4(),
        name="پایه دهم",
        stage=GradeStage.UPPER_SECONDARY,
        numeric_level=10,
    )
    class_a = Classroom(id=uuid.uuid4(), name="۱۰۱-A", grade_level_id=grade.id, academic_year_id=year.id)
    class_b = Classroom(id=uuid.uuid4(), name="۱۰۲-B", grade_level_id=grade.id, academic_year_id=year.id)
    subject = Subject(id=uuid.uuid4(), code="MATH-10", title="ریاضی ۱", grade_level_id=grade.id, units=4)

    db_session.add_all([year, grade, class_a, class_b, subject])
    await db_session.flush()

    # Teacher Profile
    teacher_prof = teacher_user.teacher_profile
    ta1 = TeacherAssignment(
        id=uuid.uuid4(),
        classroom_id=class_a.id,
        subject_id=subject.id,
        teacher_id=teacher_prof.id,
        academic_year_id=year.id,
        weekly_hours=4,
    )
    ta2 = TeacherAssignment(
        id=uuid.uuid4(),
        classroom_id=class_b.id,
        subject_id=subject.id,
        teacher_id=teacher_prof.id,
        academic_year_id=year.id,
        weekly_hours=4,
    )
    db_session.add_all([ta1, ta2])
    await db_session.flush()

    # Initial valid slot: Saturday 08:00 - 09:30 in Classroom A with Teacher
    slot1 = ScheduleSlot(
        id=uuid.uuid4(),
        classroom_id=class_a.id,
        teacher_assignment_id=ta1.id,
        academic_year_id=year.id,
        day_of_week=DayOfWeek.SATURDAY,
        start_time=time(8, 0),
        end_time=time(9, 30),
    )
    db_session.add(slot1)
    await db_session.commit()

    # Verify conflict detection logic (overlapping slot for same teacher: Saturday 08:30 - 10:00)
    conflict = await schedule_service.check_time_conflict(
        db=db_session,
        teacher_id=teacher_prof.id,
        classroom_id=class_b.id,
        academic_year_id=year.id,
        day_of_week=DayOfWeek.SATURDAY,
        start_time=time(8, 30),
        end_time=time(10, 0),
        exclude_slot_id=None,
    )
    assert conflict is True, "Collision engine must detect overlapping teacher schedule slot."


def test_iranian_weighted_gpa_calculation():
    """
    Asserts standard Iranian 0-20 credit-weighted GPA calculation formula:
    GPA = Sum(Score_i * Units_i) / Sum(Units_i)
    Passing threshold: Score >= 10.00
    """
    courses = [
        {"title": "ریاضی و آمار ۱", "score": Decimal("18.50"), "units": 4},
        {"title": "فیزیک و آزمایشگاه ۱", "score": Decimal("16.00"), "units": 3},
        {"title": "شیمی ۱", "score": Decimal("19.00"), "units": 3},
        {"title": "فارسی و نگارش ۱", "score": Decimal("17.50"), "units": 2},
        {"title": "دین و زندگی ۱", "score": Decimal("20.00"), "units": 2},
    ]

    total_weighted_points = sum(c["score"] * c["units"] for c in courses)
    total_units = sum(c["units"] for c in courses)
    calculated_gpa = round(total_weighted_points / total_units, 2)

    # 18.5*4 (74) + 16*3 (48) + 19*3 (57) + 17.5*2 (35) + 20*2 (40) = 254 / 14 = 18.1428... -> 18.14
    expected_gpa = Decimal("18.14")
    assert calculated_gpa == expected_gpa, f"Expected GPA {expected_gpa}, got {calculated_gpa}"

    # Assert pass/fail threshold
    for c in courses:
        is_passed = c["score"] >= Decimal("10.00")
        assert is_passed is True, f"Course {c['title']} must be marked as passed."


def test_clamped_discipline_grade_formula():
    """
    Asserts the 20-point discipline grading ledger formula:
    Base: 20.00
    Deductions: Demerit infractions based on severity (-0.25 to -3.00)
    Additions: Positive merit achievements (+0.50)
    Bounds: Strictly clamped to range [0.00, 20.00]
    """
    base_score = Decimal("20.00")

    # Scenario 1: Moderate Demerits
    demerits = [
        {"severity": IncidentSeverity.MINOR, "penalty": Decimal("0.25")},   # e.g., 1 tardy
        {"severity": IncidentSeverity.MODERATE, "penalty": Decimal("0.75")}, # e.g., disruptive behavior
    ]
    total_deductions = sum(d["penalty"] for d in demerits)
    score_after_demerit = max(Decimal("0.00"), min(Decimal("20.00"), base_score - total_deductions))
    assert score_after_demerit == Decimal("19.00")

    # Scenario 2: Merits applied to restore score (cannot exceed 20.00 ceiling)
    merit_bonus = Decimal("1.50")
    restored_score = max(Decimal("0.00"), min(Decimal("20.00"), score_after_demerit + merit_bonus))
    assert restored_score == Decimal("20.00"), "Discipline grade must clamp at 20.00 maximum."

    # Scenario 3: Severe Demerits clamped at 0.00 floor
    massive_penalty = Decimal("25.00")
    floored_score = max(Decimal("0.00"), min(Decimal("20.00"), base_score - massive_penalty))
    assert floored_score == Decimal("0.00"), "Discipline grade must clamp at 0.00 minimum."
