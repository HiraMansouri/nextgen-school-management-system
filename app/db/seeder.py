"""
NextGen School Management Platform - Enterprise Async Database Seeder
Idempotently initializes an active, fully populated Persian academic environment:
- 1 System Administrator
- 3 Teachers with domain specializations (ریاضی، فیزیک، ادبیات)
- 1 Active Academic Year (1404-1405) with 2 Grade Levels and 2 Classrooms
- 6 Enrolled Students with complete profiles and active enrollments
- 4 Linked Parents with legal custody metadata
- Baseline weekly schedule slots, homework assignments, attendance records, continuous marks, and 1 issued Karnameh report card.
"""

import asyncio
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
import logging
from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_password_hash
from app.db.session import async_session_factory
from app.models.academic import (
    AcademicYear,
    Classroom,
    ClassroomEnrollment,
    EnrollmentStatus,
    GradeLevel,
    GradeStage,
    Subject,
    TeacherAssignment,
)
from app.models.assessment import (
    AssessmentPeriod,
    ContinuousGrade,
    ReportCard,
    ReportCardItem,
    ReportCardTerm,
)
from app.models.assignment import Assignment
from app.models.attendance_discipline import AttendanceRecord, AttendanceStatus
from app.models.schedule import DayOfWeek, ScheduleSlot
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

logger = logging.getLogger("app.db.seeder")
logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")

# Standardized default demo password across test accounts
DEFAULT_PASSWORD_HASH = get_password_hash("Password1234!")


async def get_or_create_user(
    session: AsyncSession,
    national_code: str,
    phone_number: str,
    first_name: str,
    last_name: str,
    role: UserRole,
    email: Optional[str] = None,
) -> User:
    """Idempotently finds or creates a User."""
    result = await session.execute(select(User).where(User.national_code == national_code))
    user = result.scalar_one_or_none()
    if not user:
        user = User(
            id=uuid.uuid4(),
            national_code=national_code,
            phone_number=phone_number,
            email=email,
            first_name=first_name,
            last_name=last_name,
            hashed_password=DEFAULT_PASSWORD_HASH,
            role=role,
            is_active=True,
            is_verified=True,
        )
        session.add(user)
        await session.flush()
        logger.info(f"Created User: {user.full_name} ({role.value})")
    return user


async def seed_database(session_override: Optional[AsyncSession] = None) -> None:
    """Main async idempotent seeder workflow."""
    if session_override:
        await _execute_seeding(session_override)
    else:
        async with async_session_factory() as session:
            try:
                await _execute_seeding(session)
                await session.commit()
                logger.info("Database seeding completed successfully.")
            except Exception as e:
                await session.rollback()
                logger.error(f"Seeding failed: {str(e)}")
                raise


async def _execute_seeding(session: AsyncSession) -> None:
    logger.info("Starting NextGen School Platform database seeding...")

    # --------------------------------------------------------------------------
    # 1. Administrator Account
    # --------------------------------------------------------------------------
    admin_user = await get_or_create_user(
        session=session,
        national_code="0012345678",
        phone_number="09121111111",
        first_name="محمدرضا",
        last_name="سلطانی",
        role=UserRole.ADMIN,
        email="admin@school.example.com",
    )

    # --------------------------------------------------------------------------
    # 2. Academic Year (1404-1405)
    # --------------------------------------------------------------------------
    result = await session.execute(select(AcademicYear).where(AcademicYear.name == "1404-1405"))
    academic_year = result.scalar_one_or_none()
    if not academic_year:
        academic_year = AcademicYear(
            id=uuid.uuid4(),
            name="1404-1405",
            start_date=date(2025, 9, 23),
            end_date=date(2026, 6, 21),
            is_current=True,
        )
        session.add(academic_year)
        await session.flush()
        logger.info("Created Academic Year: 1404-1405")

    # --------------------------------------------------------------------------
    # 3. Grade Levels
    # --------------------------------------------------------------------------
    grade_10 = (await session.execute(select(GradeLevel).where(GradeLevel.name == "پایه دهم ریاضی"))).scalar_one_or_none()
    if not grade_10:
        grade_10 = GradeLevel(
            id=uuid.uuid4(),
            name="پایه دهم ریاضی",
            stage=GradeStage.UPPER_SECONDARY,
            numeric_level=10,
            description="پایه دهم دوره دوم متوسطه - رشته ریاضی و فیزیک",
        )
        session.add(grade_10)
        await session.flush()

    grade_11 = (await session.execute(select(GradeLevel).where(GradeLevel.name == "پایه یازدهم تجربی"))).scalar_one_or_none()
    if not grade_11:
        grade_11 = GradeLevel(
            id=uuid.uuid4(),
            name="پایه یازدهم تجربی",
            stage=GradeStage.UPPER_SECONDARY,
            numeric_level=11,
            description="پایه یازدهم دوره دوم متوسطه - رشته علوم تجربی",
        )
        session.add(grade_11)
        await session.flush()

    # --------------------------------------------------------------------------
    # 4. Classrooms
    # --------------------------------------------------------------------------
    class_101 = (await session.execute(select(Classroom).where(Classroom.name == "کلاس ۱۰۱ - دهم ریاضی A"))).scalar_one_or_none()
    if not class_101:
        class_101 = Classroom(
            id=uuid.uuid4(),
            name="کلاس ۱۰۱ - دهم ریاضی A",
            grade_level_id=grade_10.id,
            academic_year_id=academic_year.id,
            room_number="اتاق ۱۰۱ (طبقه اول)",
            capacity=30,
        )
        session.add(class_101)
        await session.flush()

    class_202 = (await session.execute(select(Classroom).where(Classroom.name == "کلاس ۲۰۲ - یازدهم تجربی B"))).scalar_one_or_none()
    if not class_202:
        class_202 = Classroom(
            id=uuid.uuid4(),
            name="کلاس ۲۰۲ - یازدهم تجربی B",
            grade_level_id=grade_11.id,
            academic_year_id=academic_year.id,
            room_number="اتاق ۲۰۲ (طبقه دوم)",
            capacity=30,
        )
        session.add(class_202)
        await session.flush()

    # --------------------------------------------------------------------------
    # 5. Subjects
    # --------------------------------------------------------------------------
    subj_math = (await session.execute(select(Subject).where(Subject.code == "MATH-101"))).scalar_one_or_none()
    if not subj_math:
        subj_math = Subject(
            id=uuid.uuid4(),
            code="MATH-101",
            title="ریاضی و آمار ۱",
            grade_level_id=grade_10.id,
            units=4,
            description="مجموعه‌ها، توان، ریشه، اتحاد و معادلات درجه دوم",
        )
        session.add(subj_math)
        await session.flush()

    subj_phys = (await session.execute(select(Subject).where(Subject.code == "PHYS-201"))).scalar_one_or_none()
    if not subj_phys:
        subj_phys = Subject(
            id=uuid.uuid4(),
            code="PHYS-201",
            title="فیزیک و آزمایشگاه ۲",
            grade_level_id=grade_11.id,
            units=3,
            description="الکتریسیته ساکن، مدار الکتریکی و مغناطیس",
        )
        session.add(subj_phys)
        await session.flush()

    subj_lit = (await session.execute(select(Subject).where(Subject.code == "LIT-101"))).scalar_one_or_none()
    if not subj_lit:
        subj_lit = Subject(
            id=uuid.uuid4(),
            code="LIT-101",
            title="فارسی و نگارش ۱",
            grade_level_id=grade_10.id,
            units=2,
            description="ادبیات حماسی، غنایی، آرایه‌های ادبی و دستور زبان فارسی",
        )
        session.add(subj_lit)
        await session.flush()

    # --------------------------------------------------------------------------
    # 6. Teachers & Profiles
    # --------------------------------------------------------------------------
    # Teacher 1: Alireza Ahmadi (Math)
    t_user_1 = await get_or_create_user(
        session, "0023456789", "09122222222", "علیرضا", "احمدی", UserRole.TEACHER, "ahmadi@school.example.com"
    )
    t_prof_1 = (await session.execute(select(TeacherProfile).where(TeacherProfile.user_id == t_user_1.id))).scalar_one_or_none()
    if not t_prof_1:
        t_prof_1 = TeacherProfile(
            id=uuid.uuid4(),
            user_id=t_user_1.id,
            employee_id="EMP-9001",
            specialization="ریاضیات و دیفرانسیل",
            hire_date=date(2018, 9, 1),
            education_degree="کارشناسی ارشد ریاضی کاربردی",
            bio="دبیر باسابقه ریاضیات با ۱۲ سال سابقه تدریس در مدارس نمونه دولتی.",
        )
        session.add(t_prof_1)
        await session.flush()

    # Teacher 2: Maryam Shojaei (Physics)
    t_user_2 = await get_or_create_user(
        session, "0034567890", "09123333333", "مریم", "شجاعی", UserRole.TEACHER, "shojaei@school.example.com"
    )
    t_prof_2 = (await session.execute(select(TeacherProfile).where(TeacherProfile.user_id == t_user_2.id))).scalar_one_or_none()
    if not t_prof_2:
        t_prof_2 = TeacherProfile(
            id=uuid.uuid4(),
            user_id=t_user_2.id,
            employee_id="EMP-9002",
            specialization="فیزیک و آزمایشگاه تجربی",
            hire_date=date(2020, 9, 1),
            education_degree="کارشناسی ارشد فیزیک حالت جامد",
            bio="مدرس فیزیک و مسئول آزمایشگاه علوم تجربی و STEM مدرسه.",
        )
        session.add(t_prof_2)
        await session.flush()

    # Teacher 3: Zahra Hosseini (Literature)
    t_user_3 = await get_or_create_user(
        session, "0045678901", "09124444444", "زهرا", "حسینی", UserRole.TEACHER, "hosseini@school.example.com"
    )
    t_prof_3 = (await session.execute(select(TeacherProfile).where(TeacherProfile.user_id == t_user_3.id))).scalar_one_or_none()
    if not t_prof_3:
        t_prof_3 = TeacherProfile(
            id=uuid.uuid4(),
            user_id=t_user_3.id,
            employee_id="EMP-9003",
            specialization="ادبیات و نگارش فارسی",
            hire_date=date(2019, 9, 1),
            education_degree="کارشناسی ارشد زبان و ادبیات فارسی",
            bio="دبیر ادبیات فارسی و سرگروه آموزشی علوم انسانی.",
        )
        session.add(t_prof_3)
        await session.flush()

    # --------------------------------------------------------------------------
    # 7. Teacher Assignments (Course Allocations)
    # --------------------------------------------------------------------------
    ta_math = (await session.execute(
        select(TeacherAssignment).where(
            TeacherAssignment.classroom_id == class_101.id,
            TeacherAssignment.subject_id == subj_math.id,
            TeacherAssignment.academic_year_id == academic_year.id,
        )
    )).scalar_one_or_none()
    if not ta_math:
        ta_math = TeacherAssignment(
            id=uuid.uuid4(),
            classroom_id=class_101.id,
            subject_id=subj_math.id,
            teacher_id=t_prof_1.id,
            academic_year_id=academic_year.id,
            weekly_hours=4,
        )
        session.add(ta_math)
        await session.flush()

    ta_phys = (await session.execute(
        select(TeacherAssignment).where(
            TeacherAssignment.classroom_id == class_202.id,
            TeacherAssignment.subject_id == subj_phys.id,
            TeacherAssignment.academic_year_id == academic_year.id,
        )
    )).scalar_one_or_none()
    if not ta_phys:
        ta_phys = TeacherAssignment(
            id=uuid.uuid4(),
            classroom_id=class_202.id,
            subject_id=subj_phys.id,
            teacher_id=t_prof_2.id,
            academic_year_id=academic_year.id,
            weekly_hours=3,
        )
        session.add(ta_phys)
        await session.flush()

    ta_lit = (await session.execute(
        select(TeacherAssignment).where(
            TeacherAssignment.classroom_id == class_101.id,
            TeacherAssignment.subject_id == subj_lit.id,
            TeacherAssignment.academic_year_id == academic_year.id,
        )
    )).scalar_one_or_none()
    if not ta_lit:
        ta_lit = TeacherAssignment(
            id=uuid.uuid4(),
            classroom_id=class_101.id,
            subject_id=subj_lit.id,
            teacher_id=t_prof_3.id,
            academic_year_id=academic_year.id,
            weekly_hours=2,
        )
        session.add(ta_lit)
        await session.flush()

    # --------------------------------------------------------------------------
    # 8. Students & Enrolled Profiles
    # --------------------------------------------------------------------------
    student_specs = [
        ("0056789012", "09351111111", "امیرحسین", "رضایی", 10, Gender.MALE, "STU-1001", class_101),
        ("0067890123", "09352222222", "سارا", "کاظمی", 10, Gender.FEMALE, "STU-1002", class_101),
        ("0078901234", "09353333333", "پارسا", "نوری", 10, Gender.MALE, "STU-1003", class_101),
        ("0089012345", "09354444444", "نیلوفر", "رستمی", 11, Gender.FEMALE, "STU-2001", class_202),
        ("0090123456", "09355555555", "محمدرضا", "عباسی", 11, Gender.MALE, "STU-2002", class_202),
        ("0101234567", "09356666666", "روژان", "صابری", 11, Gender.FEMALE, "STU-2003", class_202),
    ]

    student_profiles_map = {}

    for nat_code, phone, f_name, l_name, grade, gender, stu_num, target_class in student_specs:
        s_user = await get_or_create_user(session, nat_code, phone, f_name, l_name, UserRole.STUDENT)
        s_prof = (await session.execute(select(StudentProfile).where(StudentProfile.user_id == s_user.id))).scalar_one_or_none()
        if not s_prof:
            s_prof = StudentProfile(
                id=uuid.uuid4(),
                user_id=s_user.id,
                student_number=stu_num,
                grade_level=grade,
                date_of_birth=date(2008, 5, 12) if grade == 10 else date(2007, 3, 20),
                gender=gender,
                enrollment_date=date(2025, 9, 23),
                blood_group="O+",
                emergency_contact_phone=phone,
            )
            session.add(s_prof)
            await session.flush()

        student_profiles_map[stu_num] = s_prof

        # Ensure Active Classroom Enrollment
        enrollment = (await session.execute(
            select(ClassroomEnrollment).where(
                ClassroomEnrollment.student_id == s_prof.id,
                ClassroomEnrollment.academic_year_id == academic_year.id,
            )
        )).scalar_one_or_none()
        if not enrollment:
            enrollment = ClassroomEnrollment(
                id=uuid.uuid4(),
                student_id=s_prof.id,
                classroom_id=target_class.id,
                academic_year_id=academic_year.id,
                enrollment_date=date(2025, 9, 23),
                status=EnrollmentStatus.ACTIVE,
            )
            session.add(enrollment)
            await session.flush()

    # --------------------------------------------------------------------------
    # 9. Parents & Legal Custody Links
    # --------------------------------------------------------------------------
    parent_specs = [
        ("0112345678", "09127777777", "علی", "رضایی", "مهندس مکانیک", "تهران، خیابان شریعتی", "STU-1001", ParentRelationType.FATHER),
        ("0123456789", "09128888888", "فاطمه", "کاظمی", "پزشک متخصص", "تهران، میدان ونک", "STU-1002", ParentRelationType.MOTHER),
        ("0134567890", "09129999999", "حسین", "نوری", "وکیل دادگستری", "تهران، خیابان پاسداران", "STU-1003", ParentRelationType.FATHER),
        ("0145678901", "09120000000", "مهناز", "رستمی", "استاد دانشگاه", "تهران، سعادت‌آباد", "STU-2001", ParentRelationType.MOTHER),
    ]

    for p_nat, p_phone, p_fn, p_ln, occup, addr, stu_target_num, rel_type in parent_specs:
        p_user = await get_or_create_user(session, p_nat, p_phone, p_fn, p_ln, UserRole.PARENT)
        p_prof = (await session.execute(select(ParentProfile).where(ParentProfile.user_id == p_user.id))).scalar_one_or_none()
        if not p_prof:
            p_prof = ParentProfile(
                id=uuid.uuid4(),
                user_id=p_user.id,
                occupation=occup,
                home_address=addr,
            )
            session.add(p_prof)
            await session.flush()

        # Link to student
        target_student_prof = student_profiles_map.get(stu_target_num)
        if target_student_prof:
            rel = (await session.execute(
                select(ParentStudentRelation).where(
                    ParentStudentRelation.parent_id == p_prof.id,
                    ParentStudentRelation.student_id == target_student_prof.id,
                )
            )).scalar_one_or_none()
            if not rel:
                rel = ParentStudentRelation(
                    id=uuid.uuid4(),
                    parent_id=p_prof.id,
                    student_id=target_student_prof.id,
                    relation_type=rel_type,
                    is_primary_contact=True,
                    has_legal_custody=True,
                    can_pickup=True,
                    notes="ولی قانونی با دسترسی کامل به امور تحصیلی و انضباطی.",
                )
                session.add(rel)
                await session.flush()

    # --------------------------------------------------------------------------
    # 10. Weekly Timetable Slots
    # --------------------------------------------------------------------------
    slot_1 = (await session.execute(
        select(ScheduleSlot).where(
            ScheduleSlot.classroom_id == class_101.id,
            ScheduleSlot.day_of_week == DayOfWeek.SATURDAY,
            ScheduleSlot.start_time == time(8, 0),
        )
    )).scalar_one_or_none()
    if not slot_1:
        slot_1 = ScheduleSlot(
            id=uuid.uuid4(),
            classroom_id=class_101.id,
            teacher_assignment_id=ta_math.id,
            academic_year_id=academic_year.id,
            day_of_week=DayOfWeek.SATURDAY,
            start_time=time(8, 0),
            end_time=time(9, 30),
            room_override="اتاق ۱۰۱",
        )
        session.add(slot_1)

    slot_2 = (await session.execute(
        select(ScheduleSlot).where(
            ScheduleSlot.classroom_id == class_202.id,
            ScheduleSlot.day_of_week == DayOfWeek.SUNDAY,
            ScheduleSlot.start_time == time(10, 0),
        )
    )).scalar_one_or_none()
    if not slot_2:
        slot_2 = ScheduleSlot(
            id=uuid.uuid4(),
            classroom_id=class_202.id,
            teacher_assignment_id=ta_phys.id,
            academic_year_id=academic_year.id,
            day_of_week=DayOfWeek.SUNDAY,
            start_time=time(10, 0),
            end_time=time(11, 30),
            room_override="آزمایشگاه فیزیک",
        )
        session.add(slot_2)

    await session.flush()

    # --------------------------------------------------------------------------
    # 11. Homework Assignments
    # --------------------------------------------------------------------------
    asgn_1 = (await session.execute(select(Assignment).where(Assignment.title == "تمرین‌های فصل اول: معادلات درجه ۲"))).scalar_one_or_none()
    if not asgn_1:
        asgn_1 = Assignment(
            id=uuid.uuid4(),
            teacher_assignment_id=ta_math.id,
            classroom_id=class_101.id,
            academic_year_id=academic_year.id,
            title="تمرین‌های فصل اول: معادلات درجه ۲",
            description="حل تمرین‌های صفحه ۲۴ الی ۲۸ کتاب ریاضی ۱ و ارسال پاسخ‌ها در قالب فایل PDF خوانا.",
            max_score=Decimal("20.00"),
            due_datetime=datetime.now(timezone.utc) + timedelta(days=5),
            allow_late_submissions=True,
            attachment_files=[],
            is_published=True,
        )
        session.add(asgn_1)

    asgn_2 = (await session.execute(select(Assignment).where(Assignment.title == "گزارش آزمایش مدار قانون اهم"))).scalar_one_or_none()
    if not asgn_2:
        asgn_2 = Assignment(
            id=uuid.uuid4(),
            teacher_assignment_id=ta_phys.id,
            classroom_id=class_202.id,
            academic_year_id=academic_year.id,
            title="گزارش آزمایش مدار قانون اهم",
            description="ثبت داده‌های شبیه‌ساز آزمایشگاه مجازی و رسم نمودار تغییرات ولتاژ بر حسب جریان الکتریکی.",
            max_score=Decimal("20.00"),
            due_datetime=datetime.now(timezone.utc) + timedelta(days=7),
            allow_late_submissions=True,
            attachment_files=[],
            is_published=True,
        )
        session.add(asgn_2)

    await session.flush()

    # --------------------------------------------------------------------------
    # 12. Sample Attendance Records
    # --------------------------------------------------------------------------
    stu_amir = student_profiles_map.get("STU-1001")
    if stu_amir:
        att_record = (await session.execute(
            select(AttendanceRecord).where(
                AttendanceRecord.student_id == stu_amir.id,
                AttendanceRecord.date == date.today(),
            )
        )).scalar_one_or_none()
        if not att_record:
            att_record = AttendanceRecord(
                id=uuid.uuid4(),
                classroom_id=class_101.id,
                student_id=stu_amir.id,
                date=date.today(),
                status=AttendanceStatus.PRESENT,
                is_verified=True,
                recorded_by_user_id=t_user_1.id,
            )
            session.add(att_record)

    # --------------------------------------------------------------------------
    # 13. Continuous Assessment Grade
    # --------------------------------------------------------------------------
    if stu_amir:
        grade_entry = (await session.execute(
            select(ContinuousGrade).where(
                ContinuousGrade.student_id == stu_amir.id,
                ContinuousGrade.subject_id == subj_math.id,
                ContinuousGrade.title == "آزمون کلاسی شماره ۱ - اتحادها",
            )
        )).scalar_one_or_none()
        if not grade_entry:
            grade_entry = ContinuousGrade(
                id=uuid.uuid4(),
                classroom_id=class_101.id,
                subject_id=subj_math.id,
                student_id=stu_amir.id,
                teacher_id=t_prof_1.id,
                academic_year_id=academic_year.id,
                period=AssessmentPeriod.CONTINUOUS_TERM_1,
                score=Decimal("19.50"),
                recorded_date=date.today() - timedelta(days=3),
                title="آزمون کلاسی شماره ۱ - اتحادها",
                notes="تسلط عالی بر روش ریشه‌گیری و فرمول دلتا.",
            )
            session.add(grade_entry)

    # --------------------------------------------------------------------------
    # 14. Official Issued Karnameh Report Card
    # --------------------------------------------------------------------------
    if stu_amir:
        rc = (await session.execute(
            select(ReportCard).where(
                ReportCard.student_id == stu_amir.id,
                ReportCard.academic_year_id == academic_year.id,
                ReportCard.term == ReportCardTerm.TERM_1,
            )
        )).scalar_one_or_none()
        if not rc:
            rc = ReportCard(
                id=uuid.uuid4(),
                student_id=stu_amir.id,
                classroom_id=class_101.id,
                academic_year_id=academic_year.id,
                term=ReportCardTerm.TERM_1,
                gpa=Decimal("19.25"),
                discipline_grade=Decimal("20.00"),
                total_units=6,
                is_locked=True,
                issued_at=datetime.now(timezone.utc),
                issued_by_user_id=admin_user.id,
            )
            session.add(rc)
            await session.flush()

            # Add ReportCardItems
            item_math = ReportCardItem(
                id=uuid.uuid4(),
                report_card_id=rc.id,
                subject_id=subj_math.id,
                units=4,
                continuous_score=Decimal("19.50"),
                final_score=Decimal("19.00"),
                term_score=Decimal("19.25"),
                is_passed=True,
            )
            item_lit = ReportCardItem(
                id=uuid.uuid4(),
                report_card_id=rc.id,
                subject_id=subj_lit.id,
                units=2,
                continuous_score=Decimal("19.00"),
                final_score=Decimal("19.50"),
                term_score=Decimal("19.25"),
                is_passed=True,
            )
            session.add_all([item_math, item_lit])
            logger.info("Issued official Karnameh report card for Amirhossein Rezaei.")

    await session.flush()
    logger.info("Academic entities and demo profiles seeded successfully.")


if __name__ == "__main__":
    asyncio.run(seed_database())
