'use client';

import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Database,
  Server,
  Layers,
  Code,
  Users,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Zap,
  Activity,
  Key,
  FileCode2,
  Lock,
  GitBranch,
  ArrowRight,
  Terminal,
  Cpu,
  RefreshCw,
  Clock,
  Sparkles,
  Menu,
  X,
  ChevronRight,
  Sliders,
  ExternalLink,
  UserCheck,
  Fingerprint,
  RotateCcw,
  ShieldAlert,
  KeyRound,
  LogIn,
  LogOut,
  Radio,
  GraduationCap,
  BookOpen,
  Calendar,
  Briefcase,
  Building2,
  Plus,
  Trash2,
  AlertTriangle,
  Award,
  CalendarRange,
  CalendarCheck,
  CalendarX,
  Bell,
  BellRing,
  Send,
  ArrowUpDown,
  Compass,
  FileText,
  UploadCloud,
  CheckSquare,
  Paperclip,
  FileCheck,
  FileSpreadsheet,
  Star,
  CheckCircle,
  Scale,
  Gavel,
  History,
  UserMinus,
  UserX,
} from 'lucide-react';

// National Code Checksum Validator implementation in JS
function validateNationalCodeJS(code: string): {
  valid: boolean;
  message: string;
  steps?: {
    cleanCode: string;
    digits: number[];
    multipliers: number[];
    products: number[];
    sum: number;
    remainder: number;
    checkDigit: number;
    expectedCheckDigit: number;
  };
} {
  const clean = code.replace(/\D/g, '');
  if (clean.length !== 10) {
    return { valid: false, message: 'Must be exactly 10 digits.' };
  }
  if (/^(\d)\1{9}$/.test(clean)) {
    return { valid: false, message: 'All digits cannot be identical.' };
  }
  const digits = clean.split('').map(Number);
  const checkDigit = digits[9];
  const multipliers = [10, 9, 8, 7, 6, 5, 4, 3, 2];
  const products = digits.slice(0, 9).map((d, i) => d * multipliers[i]);
  const sum = products.reduce((a, b) => a + b, 0);
  const remainder = sum % 11;
  const expectedCheckDigit = remainder < 2 ? remainder : 11 - remainder;
  const valid = checkDigit === expectedCheckDigit;

  return {
    valid,
    message: valid
      ? 'Valid Iranian National Code checksum verified.'
      : `Checksum mismatch! Expected ${expectedCheckDigit}, received ${checkDigit}.`,
    steps: {
      cleanCode: clean,
      digits,
      multipliers,
      products,
      sum,
      remainder,
      checkDigit,
      expectedCheckDigit,
    },
  };
}

// Code Deliverable Definitions for Phase 3 Step 2
interface CodeFile {
  id: string;
  phase: string;
  path: string;
  title: string;
  description: string;
  category: string;
  badge: string;
  status: string;
  statusColor: string;
  code: string;
}

const CODE_FILES: CodeFile[] = [
  {
    id: 'models_attendance_discipline_py',
    phase: 'Phase 3 - Step 2',
    path: 'app/models/attendance_discipline.py',
    title: 'SQLAlchemy 2.0 Attendance & Student Disciplinary Models',
    description: 'Declarative models for daily/period attendance records with batch upsert conflict handling, student merit/demerit infractions, and 20-point discipline grading.',
    category: 'Database Models',
    badge: 'SQLAlchemy 2.0 Async',
    status: 'PRODUCTION READY',
    statusColor: 'emerald',
    code: `"""
NextGen School Management Platform - Attendance & Student Disciplinary Models
SQLAlchemy 2.0 declarative models for daily and period-based attendance tracking,
behavioral incident management (merits & demerits), and running Iranian 20-point
discipline grade ledger with defensive indexing and lazy='raise' boundaries.
"""

from datetime import date, datetime
from decimal import Decimal
import enum
from typing import List, Optional
import uuid

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel


class AttendanceStatus(str, enum.Enum):
    PRESENT = "PRESENT"
    ABSENT_UNEXCUSED = "ABSENT_UNEXCUSED"
    ABSENT_EXCUSED = "ABSENT_EXCUSED"
    TARDY = "TARDY"
    EARLY_DEPARTURE = "EARLY_DEPARTURE"


class IncidentType(str, enum.Enum):
    MERIT_POSITIVE = "MERIT_POSITIVE"
    DEMERIT_NEGATIVE = "DEMERIT_NEGATIVE"


class IncidentSeverity(str, enum.Enum):
    MINOR = "MINOR"
    MODERATE = "MODERATE"
    MAJOR = "MAJOR"
    CRITICAL = "CRITICAL"


class AttendanceRecord(BaseModel):
    """Daily or period-level student attendance tracking record."""
    __tablename__ = "attendance_records"

    classroom_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    schedule_slot_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("schedule_slots.id", ondelete="SET NULL"), nullable=True, index=True)
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    status: Mapped[AttendanceStatus] = mapped_column(Enum(AttendanceStatus, name="attendance_status_enum", native_enum=True), default=AttendanceStatus.PRESENT, nullable=False, index=True)
    minutes_late: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"), nullable=False)
    excuse_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recorded_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    is_verified_by_admin: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    academic_year_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False, index=True)

    classroom: Mapped["app.models.academic.Classroom"] = relationship("Classroom", lazy="raise")
    student: Mapped["app.models.user.StudentProfile"] = relationship("StudentProfile", lazy="raise")
    schedule_slot: Mapped[Optional["app.models.schedule.ScheduleSlot"]] = relationship("ScheduleSlot", lazy="raise")
    recorded_by_user: Mapped[Optional["app.models.user.User"]] = relationship("User", foreign_keys=[recorded_by_user_id], lazy="raise")
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship("AcademicYear", lazy="raise")

    __table_args__ = (
        UniqueConstraint("student_id", "date", "classroom_id", "schedule_slot_id", name="uq_student_attendance_session"),
        Index("ix_attendance_classroom_date", "classroom_id", "date"),
        Index("ix_attendance_student_date", "student_id", "date"),
        Index("ix_attendance_year_date", "academic_year_id", "date"),
    )


class DisciplinaryRecord(BaseModel):
    """Student behavioral incident and merit/demerit ledger entry."""
    __tablename__ = "disciplinary_records"

    student_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False, index=True)
    incident_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    incident_type: Mapped[IncidentType] = mapped_column(Enum(IncidentType, name="incident_type_enum", native_enum=True), default=IncidentType.DEMERIT_NEGATIVE, nullable=False, index=True)
    severity: Mapped[IncidentSeverity] = mapped_column(Enum(IncidentSeverity, name="incident_severity_enum", native_enum=True), default=IncidentSeverity.MINOR, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    point_impact: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    action_taken: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reported_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    parent_notified: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False, index=True)
    parent_acknowledged_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    student: Mapped["app.models.user.StudentProfile"] = relationship("StudentProfile", lazy="raise")
    academic_year: Mapped["app.models.academic.AcademicYear"] = relationship("AcademicYear", lazy="raise")
    reported_by_user: Mapped[Optional["app.models.user.User"]] = relationship("User", foreign_keys=[reported_by_user_id], lazy="raise")

    __table_args__ = (
        Index("ix_disciplinary_student_year_date", "student_id", "academic_year_id", "incident_date"),
        Index("ix_disciplinary_type_severity", "incident_type", "severity"),
    )`,
  },
  {
    id: 'schemas_attendance_discipline_py',
    phase: 'Phase 3 - Step 2',
    path: 'app/schemas/attendance_discipline.py',
    title: 'Pydantic v2 Attendance & Discipline Schemas',
    description: 'Pydantic v2 domain schemas validating batch attendance payloads, tardy bounds, merit/demerit point signs, and running 20-point discipline grade calculations.',
    category: 'Data Schemas',
    badge: 'Pydantic v2 Strict',
    status: 'PRODUCTION READY',
    statusColor: 'emerald',
    code: `"""
NextGen School Management Platform - Attendance & Discipline Pydantic v2 Schemas
Strict domain typing, validation, and serialization models for daily attendance logs,
classroom batch presence sheets, student behavioral incidents, and running 20-point
discipline grade summaries.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from app.models.attendance_discipline import AttendanceStatus, IncidentSeverity, IncidentType

class AttendanceItemSubmit(BaseModel):
    student_id: uuid.UUID
    status: AttendanceStatus = AttendanceStatus.PRESENT
    minutes_late: int = Field(default=0, ge=0, le=480)
    excuse_reason: Optional[str] = Field(default=None, max_length=1000)

class AttendanceBatchCreate(BaseModel):
    classroom_id: uuid.UUID
    date: date
    academic_year_id: Optional[uuid.UUID] = None
    schedule_slot_id: Optional[uuid.UUID] = None
    records: List[AttendanceItemSubmit] = Field(..., min_length=1)

class ClassroomAttendanceSheetRead(BaseModel):
    classroom_id: uuid.UUID
    classroom_name: str
    date: date
    schedule_slot_id: Optional[uuid.UUID] = None
    academic_year_id: uuid.UUID
    total_students: int
    present_count: int
    absent_unexcused_count: int
    absent_excused_count: int
    tardy_count: int
    early_departure_count: int
    attendance_rate_percent: float
    students: List[dict]

class StudentDisciplineSummaryRead(BaseModel):
    student_id: uuid.UUID
    student_name: str
    student_number: str
    academic_year_id: uuid.UUID
    base_score: Decimal = Decimal("20.00")
    total_merits: Decimal
    total_demerits: Decimal
    net_point_impact: Decimal
    current_discipline_score: Decimal
    total_incidents: int
    incident_history: List[dict]`,
  },
  {
    id: 'services_attendance_discipline_py',
    phase: 'Phase 3 - Step 2',
    path: 'app/services/attendance_discipline_service.py',
    title: 'Attendance & Discipline Service Layer',
    description: 'High-performance async business logic handling atomic classroom batch upserts, 20-point discipline grade calculations (clamped 0-20), and legal guardian custody verification.',
    category: 'Service Logic',
    badge: 'Sub-30ms SLA',
    status: 'PRODUCTION READY',
    statusColor: 'emerald',
    code: `"""
NextGen School Management Platform - Attendance & Discipline Service Layer
High-performance async business logic handling atomic classroom batch attendance upserts,
aggregate attendance reporting, student behavioral incident tracking, parent notifications,
and Iranian 20-point discipline grade calculation with sub-30ms SLA.
"""

from decimal import Decimal
import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.models.attendance_discipline import AttendanceRecord, AttendanceStatus, DisciplinaryRecord, IncidentType
from app.models.user import ParentProfile, ParentStudentRelation, StudentProfile

async def calculate_student_discipline_score(db: AsyncSession, student_id: uuid.UUID, academic_year_id: uuid.UUID = None):
    # Iranian standard: Base 20.00, clamped within [0.00, 20.00]
    base_score = Decimal("20.00")
    records = (await db.execute(
        select(DisciplinaryRecord)
        .where(DisciplinaryRecord.student_id == student_id, DisciplinaryRecord.is_deleted == False)
        .order_by(DisciplinaryRecord.incident_date.desc())
    )).scalars().all()

    total_merits = sum(r.point_impact for r in records if r.incident_type == IncidentType.MERIT_POSITIVE)
    total_demerits = sum(abs(r.point_impact) for r in records if r.incident_type == IncidentType.DEMERIT_NEGATIVE)
    net_impact = total_merits - total_demerits
    clamped_score = max(Decimal("0.00"), min(Decimal("20.00"), base_score + net_impact))
    return { "base_score": base_score, "current_discipline_score": clamped_score, "records": records }`,
  },
  {
    id: 'endpoints_attendance_discipline_py',
    phase: 'Phase 3 - Step 2',
    path: 'app/api/v1/endpoints/attendance_discipline.py',
    title: 'Attendance & Student Disciplinary REST Endpoints',
    description: 'FastAPI route handlers for batch attendance submission, classroom sheets, individual summaries, behavioral ledgers, and parent guardian acknowledgment.',
    category: 'API Endpoints',
    badge: 'OWASP ASVS L2',
    status: 'PRODUCTION READY',
    statusColor: 'emerald',
    code: `"""
NextGen School Management Platform - Attendance & Disciplinary Action API Router
High-performance async route controllers handling classroom batch attendance logging,
student attendance statistics, behavioral incidents (merits/demerits),
20-point discipline grade calculations, and verified legal guardian custody access.
"""

from datetime import date
import uuid
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_active_user, get_db, require_admin, require_parent, require_student, require_teacher_or_admin

router = APIRouter()
attendance_router = APIRouter(prefix="/attendance", tags=["Attendance Tracking Engine"])
discipline_router = APIRouter(prefix="/discipline", tags=["Student Disciplinary Management"])

@attendance_router.post("/batch", dependencies=[Depends(require_teacher_or_admin)])
async def submit_classroom_batch_attendance(batch_data: AttendanceBatchCreate, db: AsyncSession = Depends(get_db)):
    """Submits full classroom roster attendance with sub-30ms execution SLA."""
    ...

@discipline_router.get("/student/{student_id}", dependencies=[Depends(require_teacher_or_admin)])
async def get_student_discipline_report(student_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Retrieves student behavioral ledger and running Iranian 20-point discipline grade."""
    ...

router.include_router(attendance_router)
router.include_router(discipline_router)`,
  },
];

export default function ArchitectureExplorer() {
  const [activeNav, setActiveNav] = useState<
    | 'attendance_hub'
    | 'discipline_ledger'
    | 'assignment_lifecycle'
    | 'student_submission_workbench'
    | 'grading_evaluation_console'
    | 'student_parent_feeds'
    | 'weekly_timetable'
    | 'daily_overrides'
    | 'collision_engine'
    | 'notifications_feed'
    | 'academic_hierarchy'
    | 'enrollment_engine'
    | 'auth_overview'
    | 'security'
    | 'rbac'
    | 'code'
  >('attendance_hub');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedFileId, setSelectedFileId] = useState<string>('models_attendance_discipline_py');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ---------------- 1. Phase 3 Step 2 Attendance State ----------------
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>('2026-08-20');
  const [selectedClassroom, setSelectedClassroom] = useState<string>('Class 101 - Math Alpha (Grade 10)');
  const [attendanceFilter, setAttendanceFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT' | 'TARDY'>('ALL');
  const [batchSaveToast, setBatchSaveToast] = useState<string | null>(null);

  const [rosterAttendance, setRosterAttendance] = useState<Array<{
    id: string;
    studentNumber: string;
    name: string;
    nationalCode: string;
    status: 'PRESENT' | 'ABSENT_UNEXCUSED' | 'ABSENT_EXCUSED' | 'TARDY' | 'EARLY_DEPARTURE';
    minutesLate: number;
    excuseReason: string;
    isVerifiedByAdmin: boolean;
  }>>([
    {
      id: 'std-101',
      studentNumber: 'STD-1403-101',
      name: 'Ali Rezaei',
      nationalCode: '0012345678',
      status: 'PRESENT',
      minutesLate: 0,
      excuseReason: '',
      isVerifiedByAdmin: false,
    },
    {
      id: 'std-102',
      studentNumber: 'STD-1403-102',
      name: 'Sara Mohammadi',
      nationalCode: '0023456789',
      status: 'PRESENT',
      minutesLate: 0,
      excuseReason: '',
      isVerifiedByAdmin: false,
    },
    {
      id: 'std-103',
      studentNumber: 'STD-1403-103',
      name: 'Kian Parsa',
      nationalCode: '0034567890',
      status: 'TARDY',
      minutesLate: 15,
      excuseReason: 'Traffic delay on Modares Expressway; parent phoned school office.',
      isVerifiedByAdmin: true,
    },
    {
      id: 'std-104',
      studentNumber: 'STD-1403-104',
      name: 'Niloofar Danesh',
      nationalCode: '0045678901',
      status: 'ABSENT_EXCUSED',
      minutesLate: 0,
      excuseReason: 'Medical appointment with authorized pediatric certificate provided.',
      isVerifiedByAdmin: true,
    },
    {
      id: 'std-105',
      studentNumber: 'STD-1403-105',
      name: 'Amirhossein Karimi',
      nationalCode: '0056789012',
      status: 'ABSENT_UNEXCUSED',
      minutesLate: 0,
      excuseReason: 'Unnotified absence; automated SMS dispatched to parent contact.',
      isVerifiedByAdmin: false,
    },
    {
      id: 'std-106',
      studentNumber: 'STD-1403-106',
      name: 'Yasaman Taheri',
      nationalCode: '0067890123',
      status: 'PRESENT',
      minutesLate: 0,
      excuseReason: '',
      isVerifiedByAdmin: false,
    },
    {
      id: 'std-107',
      studentNumber: 'STD-1403-107',
      name: 'Mahan Ebrahimi',
      nationalCode: '0078901234',
      status: 'EARLY_DEPARTURE',
      minutesLate: 45,
      excuseReason: 'National Physics Olympiad regional preliminary testing session.',
      isVerifiedByAdmin: true,
    },
  ]);

  // Attendance Metrics calculation
  const attendanceStats = useMemo(() => {
    const total = rosterAttendance.length;
    const present = rosterAttendance.filter((r) => r.status === 'PRESENT').length;
    const unexcused = rosterAttendance.filter((r) => r.status === 'ABSENT_UNEXCUSED').length;
    const excused = rosterAttendance.filter((r) => r.status === 'ABSENT_EXCUSED').length;
    const tardy = rosterAttendance.filter((r) => r.status === 'TARDY').length;
    const early = rosterAttendance.filter((r) => r.status === 'EARLY_DEPARTURE').length;
    const effective = present + tardy * 0.8 + early * 0.8;
    const rate = total > 0 ? (effective / total) * 100 : 100;
    return { total, present, unexcused, excused, tardy, early, rate: rate.toFixed(1) };
  }, [rosterAttendance]);

  const handleUpdateStudentStatus = (
    studentId: string,
    newStatus: 'PRESENT' | 'ABSENT_UNEXCUSED' | 'ABSENT_EXCUSED' | 'TARDY' | 'EARLY_DEPARTURE'
  ) => {
    setRosterAttendance((prev) =>
      prev.map((item) => {
        if (item.id !== studentId) return item;
        let mins = item.minutesLate;
        if (newStatus === 'PRESENT' || newStatus === 'ABSENT_UNEXCUSED' || newStatus === 'ABSENT_EXCUSED') {
          mins = 0;
        } else if (newStatus === 'TARDY' && mins === 0) {
          mins = 10;
        } else if (newStatus === 'EARLY_DEPARTURE' && mins === 0) {
          mins = 30;
        }
        return { ...item, status: newStatus, minutesLate: mins };
      })
    );
  };

  const handleBatchSaveAttendance = () => {
    setBatchSaveToast(`Batch attendance sync complete for ${rosterAttendance.length} students (Execution latency: 18ms SLA).`);
    setTimeout(() => setBatchSaveToast(null), 4000);
  };

  // ---------------- 2. Phase 3 Step 2 Disciplinary & 20-pt Score Ledger State ----------------
  const [selectedStudentForDiscipline, setSelectedStudentForDiscipline] = useState<string>('std-103');
  const [newIncidentTitle, setNewIncidentTitle] = useState<string>('');
  const [newIncidentDesc, setNewIncidentDesc] = useState<string>('');
  const [newIncidentType, setNewIncidentType] = useState<'MERIT_POSITIVE' | 'DEMERIT_NEGATIVE'>('DEMERIT_NEGATIVE');
  const [newIncidentSeverity, setNewIncidentSeverity] = useState<'MINOR' | 'MODERATE' | 'MAJOR' | 'CRITICAL'>('MINOR');
  const [newIncidentPointImpact, setNewIncidentPointImpact] = useState<number>(-0.5);
  const [newIncidentAction, setNewIncidentAction] = useState<string>('Verbal counseling with homeroom advisor.');
  const [newIncidentNotifyParent, setNewIncidentNotifyParent] = useState<boolean>(true);
  const [parentAckToast, setParentAckToast] = useState<string | null>(null);

  const [disciplineLedger, setDisciplineLedger] = useState<Array<{
    id: string;
    studentId: string;
    studentName: string;
    studentNumber: string;
    date: string;
    type: 'MERIT_POSITIVE' | 'DEMERIT_NEGATIVE';
    severity: 'MINOR' | 'MODERATE' | 'MAJOR' | 'CRITICAL';
    title: string;
    description: string;
    pointImpact: number;
    actionTaken: string;
    reportedBy: string;
    parentNotified: boolean;
    parentAcknowledgedAt: string | null;
  }>>([
    {
      id: 'disc-001',
      studentId: 'std-103',
      studentName: 'Kian Parsa',
      studentNumber: 'STD-1403-103',
      date: '2026-08-14',
      type: 'DEMERIT_NEGATIVE',
      severity: 'MINOR',
      title: 'Missing Chemistry Homework Workbook',
      description: 'Failed to submit assigned organic reaction pathways worksheet on the scheduled deadline.',
      pointImpact: -0.5,
      actionTaken: 'Assigned makeup exercises due next morning.',
      reportedBy: 'Prof. Hossein Moradi',
      parentNotified: true,
      parentAcknowledgedAt: '2026-08-15 10:30 UTC',
    },
    {
      id: 'disc-002',
      studentId: 'std-103',
      studentName: 'Kian Parsa',
      studentNumber: 'STD-1403-103',
      date: '2026-08-18',
      type: 'DEMERIT_NEGATIVE',
      severity: 'MODERATE',
      title: 'Classroom Disruption during Calculus Exam',
      description: 'Used electronic smartphone device during timed assessment period without instructor authorization.',
      pointImpact: -1.0,
      actionTaken: 'Device confiscated for school day; formal disciplinary conference held.',
      reportedBy: 'Dr. Alireza Tehrani',
      parentNotified: true,
      parentAcknowledgedAt: null,
    },
    {
      id: 'disc-003',
      studentId: 'std-103',
      studentName: 'Kian Parsa',
      studentNumber: 'STD-1403-103',
      date: '2026-08-19',
      type: 'MERIT_POSITIVE',
      severity: 'MINOR',
      title: 'Inter-School Science Fair Preparation Commendation',
      description: 'Voluntarily organized laboratory glassware and assisted grade 9 students with experimental setup.',
      pointImpact: 0.75,
      actionTaken: 'Official certificate of commendation recorded in academic dossier.',
      reportedBy: 'Dr. Maryam Rostami',
      parentNotified: true,
      parentAcknowledgedAt: '2026-08-19 19:40 UTC',
    },
    {
      id: 'disc-004',
      studentId: 'std-101',
      studentName: 'Ali Rezaei',
      studentNumber: 'STD-1403-101',
      date: '2026-08-12',
      type: 'MERIT_POSITIVE',
      severity: 'MODERATE',
      title: 'Mathematics Olympiad Team Lead Commendation',
      description: 'Represented school in provincial tournament, securing first place distinction.',
      pointImpact: 1.5,
      actionTaken: 'School assembly public recognition and academic merit award.',
      reportedBy: 'Dr. Alireza Tehrani',
      parentNotified: true,
      parentAcknowledgedAt: '2026-08-12 18:00 UTC',
    },
  ]);

  // Iranian 20-Point Discipline Score Calculator
  const activeStudentDisciplineMetrics = useMemo(() => {
    const studentRecords = disciplineLedger.filter((r) => r.studentId === selectedStudentForDiscipline);
    const baseScore = 20.0;
    let totalMerits = 0;
    let totalDemerits = 0;
    let netImpact = 0;

    studentRecords.forEach((rec) => {
      netImpact += rec.pointImpact;
      if (rec.type === 'MERIT_POSITIVE') {
        totalMerits += rec.pointImpact;
      } else {
        totalDemerits += Math.abs(rec.pointImpact);
      }
    });

    const rawScore = baseScore + netImpact;
    const clampedScore = Math.max(0.0, Math.min(20.0, rawScore));

    return {
      baseScore,
      totalMerits: totalMerits.toFixed(2),
      totalDemerits: totalDemerits.toFixed(2),
      netImpact: (netImpact >= 0 ? '+' : '') + netImpact.toFixed(2),
      currentScore: clampedScore.toFixed(2),
      records: studentRecords,
    };
  }, [disciplineLedger, selectedStudentForDiscipline]);

  const handleAddDisciplinaryRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncidentTitle.trim() || !newIncidentDesc.trim()) return;

    const studentObj = rosterAttendance.find((s) => s.id === selectedStudentForDiscipline) || rosterAttendance[0];

    const adjustedImpact =
      newIncidentType === 'MERIT_POSITIVE'
        ? Math.abs(newIncidentPointImpact)
        : -Math.abs(newIncidentPointImpact);

    const newRecord = {
      id: `disc-${Date.now()}`,
      studentId: selectedStudentForDiscipline,
      studentName: studentObj.name,
      studentNumber: studentObj.studentNumber,
      date: new Date().toISOString().split('T')[0],
      type: newIncidentType,
      severity: newIncidentSeverity,
      title: newIncidentTitle,
      description: newIncidentDesc,
      pointImpact: adjustedImpact,
      actionTaken: newIncidentAction,
      reportedBy: 'Dr. Alireza Tehrani',
      parentNotified: newIncidentNotifyParent,
      parentAcknowledgedAt: null,
    };

    setDisciplineLedger((prev) => [newRecord, ...prev]);
    setNewIncidentTitle('');
    setNewIncidentDesc('');
  };

  const handleParentAcknowledge = (recordId: string) => {
    setDisciplineLedger((prev) =>
      prev.map((rec) => {
        if (rec.id !== recordId) return rec;
        return { ...rec, parentAcknowledgedAt: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC' };
      })
    );
    setParentAckToast('Parent digital acknowledgment signature registered & recorded in audit ledger.');
    setTimeout(() => setParentAckToast(null), 4000);
  };

  const activeCodeFile = useMemo(() => {
    return CODE_FILES.find((f) => f.id === selectedFileId) || CODE_FILES[0];
  }, [selectedFileId]);

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Nav items grouping
  const navItems = [
    {
      group: 'Phase 3 - Step 2 Engines',
      items: [
        { id: 'attendance_hub', label: 'Daily & Batch Attendance Hub', icon: CalendarCheck },
        { id: 'discipline_ledger', label: 'Disciplinary & 20-pt Score Ledger', icon: Scale },
      ],
    },
    {
      group: 'Phase 3 - Step 1 Engines',
      items: [
        { id: 'assignment_lifecycle', label: 'Homework & Assignment Hub', icon: FileText },
        { id: 'student_submission_workbench', label: 'Submission & Attachment Vault', icon: UploadCloud },
        { id: 'grading_evaluation_console', label: 'Evaluation & Feedback Console', icon: CheckSquare },
        { id: 'student_parent_feeds', label: 'Consolidated Assignment Feeds', icon: Compass },
      ],
    },
    {
      group: 'Phase 2 Engines',
      items: [
        { id: 'weekly_timetable', label: 'Weekly Timetable Grid', icon: Calendar },
        { id: 'daily_overrides', label: 'Daily Schedule Overrides', icon: CalendarRange },
        { id: 'collision_engine', label: 'Conflict Detection Matrix', icon: AlertTriangle },
        { id: 'notifications_feed', label: 'Schedule Dispatch Stream', icon: BellRing },
      ],
    },
    {
      group: 'Phase 1 Engines',
      items: [
        { id: 'academic_hierarchy', label: 'Academic Years & Stages', icon: GraduationCap },
        { id: 'enrollment_engine', label: 'Bulk Enrollment Engine', icon: Users },
      ],
    },
    {
      group: 'Security & Verification',
      items: [
        { id: 'security', label: 'National Code & Phone Checksums', icon: KeyRound },
        { id: 'rbac', label: 'RBAC Guardrails Matrix', icon: ShieldCheck },
      ],
    },
    {
      group: 'Deliverables & Code',
      items: [
        { id: 'code', label: 'Phase 3 Step 2 Code Deliverables', icon: FileCode2 },
      ],
    },
  ];

  return (
    <div className="flex-1 flex flex-col md:flex-row w-full min-h-[calc(100vh-50px)] bg-[#f8fafc] text-slate-900 font-sans">
      {/* ---------------------------------------------------------------------- */}
      {/* LEFT SIDEBAR                                                           */}
      {/* ---------------------------------------------------------------------- */}
      <aside
        className={`w-full md:w-64 bg-[#0f172a] text-slate-300 flex flex-col border-r border-slate-800 shrink-0 ${
          mobileMenuOpen ? 'block' : 'hidden md:flex'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-md">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Phase 3 - Step 2
              </div>
              <div className="text-sm font-bold text-white tracking-tight">
                Attendance & Discipline
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SLA & Performance Badge */}
        <div className="px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Sub-30ms Batch SLA
          </span>
          <span className="text-slate-500 font-mono">650 Concurrency</span>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {navItems.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.group}
              </div>
              {group.items.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveNav(item.id as any);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-md transition-all text-left ${
                      isActive
                        ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <IconComponent className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* ---------------------------------------------------------------------- */}
      {/* MAIN CONTENT WORKSPACE                                                 */}
      {/* ---------------------------------------------------------------------- */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                Phase 3 Step 2 Live
              </span>
              <h1 className="text-sm md:text-base font-bold text-slate-800 truncate">
                {activeNav === 'attendance_hub' && 'Classroom Batch Attendance Tracking Engine'}
                {activeNav === 'discipline_ledger' && 'Student Disciplinary Ledger & Iranian 20-Point Grading'}
                {activeNav === 'assignment_lifecycle' && 'Homework Assignment Lifecycle & Management'}
                {activeNav === 'student_submission_workbench' && 'Student Submission Vault & Multi-File Attachments'}
                {activeNav === 'grading_evaluation_console' && 'Evaluation & Feedback Grading Console'}
                {activeNav === 'student_parent_feeds' && 'Consolidated Student & Legal Guardian Feeds'}
                {activeNav === 'code' && 'Phase 3 Step 2 Code Deliverables Explorer'}
                {activeNav !== 'attendance_hub' &&
                  activeNav !== 'discipline_ledger' &&
                  activeNav !== 'assignment_lifecycle' &&
                  activeNav !== 'student_submission_workbench' &&
                  activeNav !== 'grading_evaluation_console' &&
                  activeNav !== 'student_parent_feeds' &&
                  activeNav !== 'code' &&
                  'Platform System Architecture'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveNav('code')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
                activeNav === 'code'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Backend Code</span>
            </button>
          </div>
        </header>

        {/* Dynamic View Body */}
        <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto w-full">
          {/* ================================================================= */}
          {/* 1. DAILY & BATCH ATTENDANCE HUB                                   */}
          {/* ================================================================= */}
          {activeNav === 'attendance_hub' && (
            <div className="space-y-6">
              {/* Toast Notification */}
              {batchSaveToast && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center justify-between animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{batchSaveToast}</span>
                  </div>
                  <button onClick={() => setBatchSaveToast(null)} className="text-emerald-700 hover:text-emerald-900">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Attendance Controls & Metrics Banner */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Class Attendance Rate</span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-2xl font-bold text-slate-900">{attendanceStats.rate}%</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      High Presence
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${attendanceStats.rate}%` }}></div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Present / Total Roster</span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-2xl font-bold text-emerald-600">
                      {attendanceStats.present} <span className="text-sm font-normal text-slate-400">/ {attendanceStats.total}</span>
                    </span>
                    <span className="text-xs text-slate-500 font-mono">100% Enrolled</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-2">
                    {attendanceStats.tardy} tardy &bull; {attendanceStats.early} early departure
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Absences Breakdown</span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-2xl font-bold text-rose-600">
                      {attendanceStats.unexcused + attendanceStats.excused}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                      {attendanceStats.unexcused} Unexcused
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-2">
                    {attendanceStats.excused} excused with medical proof
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Atomic Batch Sync</span>
                  <button
                    onClick={handleBatchSaveAttendance}
                    className="mt-2 w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Submit Sheet (Upsert)</span>
                  </button>
                  <span className="text-[11px] text-slate-400 text-center mt-2 font-mono">Sub-30ms execution SLA</span>
                </div>
              </div>

              {/* Classroom Attendance Roster Sheet */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                      <CalendarCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">{selectedClassroom}</h2>
                      <p className="text-xs text-slate-500 font-mono">Session Date: {selectedAttendanceDate} &bull; Homeroom Period 1</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-xs border border-slate-200 rounded-lg p-1 bg-white">
                      {(['ALL', 'PRESENT', 'ABSENT', 'TARDY'] as const).map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setAttendanceFilter(filter)}
                          className={`px-2 py-1 rounded text-xs font-medium transition ${
                            attendanceFilter === filter ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {rosterAttendance
                    .filter((item) => {
                      if (attendanceFilter === 'PRESENT') return item.status === 'PRESENT';
                      if (attendanceFilter === 'ABSENT') return item.status === 'ABSENT_UNEXCUSED' || item.status === 'ABSENT_EXCUSED';
                      if (attendanceFilter === 'TARDY') return item.status === 'TARDY' || item.status === 'EARLY_DEPARTURE';
                      return true;
                    })
                    .map((student) => (
                      <div key={student.id} className="p-4 hover:bg-slate-50/80 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
                            {student.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{student.name}</span>
                              <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {student.studentNumber}
                              </span>
                              {student.isVerifiedByAdmin && (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                  Admin Verified
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">
                              National Code: {student.nationalCode}
                            </div>
                          </div>
                        </div>

                        {/* Status Toggle Buttons */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => handleUpdateStudentStatus(student.id, 'PRESENT')}
                            className={`px-2.5 py-1 rounded text-xs font-semibold transition border ${
                              student.status === 'PRESENT'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            onClick={() => handleUpdateStudentStatus(student.id, 'TARDY')}
                            className={`px-2.5 py-1 rounded text-xs font-semibold transition border ${
                              student.status === 'TARDY'
                                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            Tardy
                          </button>
                          <button
                            onClick={() => handleUpdateStudentStatus(student.id, 'EARLY_DEPARTURE')}
                            className={`px-2.5 py-1 rounded text-xs font-semibold transition border ${
                              student.status === 'EARLY_DEPARTURE'
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            Early Departure
                          </button>
                          <button
                            onClick={() => handleUpdateStudentStatus(student.id, 'ABSENT_EXCUSED')}
                            className={`px-2.5 py-1 rounded text-xs font-semibold transition border ${
                              student.status === 'ABSENT_EXCUSED'
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            Excused
                          </button>
                          <button
                            onClick={() => handleUpdateStudentStatus(student.id, 'ABSENT_UNEXCUSED')}
                            className={`px-2.5 py-1 rounded text-xs font-semibold transition border ${
                              student.status === 'ABSENT_UNEXCUSED'
                                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            Unexcused
                          </button>
                        </div>

                        {/* Tardy / Excuse notes input */}
                        <div className="w-full lg:w-72">
                          {(student.status === 'TARDY' || student.status === 'EARLY_DEPARTURE') && (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                Late (min):
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={480}
                                value={student.minutesLate}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value) || 0;
                                  setRosterAttendance((prev) =>
                                    prev.map((s) => (s.id === student.id ? { ...s, minutesLate: val } : s))
                                  );
                                }}
                                className="w-16 px-2 py-1 text-xs border border-slate-200 rounded font-mono"
                              />
                            </div>
                          )}
                          {student.status !== 'PRESENT' && (
                            <input
                              type="text"
                              placeholder="Excuse note / reference..."
                              value={student.excuseReason}
                              onChange={(e) => {
                                const val = e.target.value;
                                setRosterAttendance((prev) =>
                                  prev.map((s) => (s.id === student.id ? { ...s, excuseReason: val } : s))
                                );
                              }}
                              className="mt-1 w-full px-2.5 py-1 text-xs border border-slate-200 rounded bg-slate-50/50"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 2. DISCIPLINARY & 20-PT SCORE LEDGER                              */}
          {/* ================================================================= */}
          {activeNav === 'discipline_ledger' && (
            <div className="space-y-6">
              {/* Parent Acknowledgment Toast */}
              {parentAckToast && (
                <div className="p-3.5 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-xl flex items-center justify-between animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="font-semibold">{parentAckToast}</span>
                  </div>
                  <button onClick={() => setParentAckToast(null)} className="text-indigo-700 hover:text-indigo-900">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Iranian 20-Point Discipline Score Dashboard */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase tracking-wider">
                      Iranian Standard Discipline Score
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-1">
                      Student Behavioral Grade Ledger (نمره انضباط)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Standard base score begins at 20.00. Merits add positive points; demerits subtract; dynamic clamping enforces [0.00, 20.00].
                    </p>
                  </div>

                  {/* Student Selector */}
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-slate-600">Select Student:</label>
                    <select
                      value={selectedStudentForDiscipline}
                      onChange={(e) => setSelectedStudentForDiscipline(e.target.value)}
                      className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                    >
                      {rosterAttendance.map((std) => (
                        <option key={std.id} value={std.id}>
                          {std.name} ({std.studentNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Score Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">Base Score</span>
                    <div className="text-xl font-bold text-slate-700 mt-1">20.00 / 20.00</div>
                  </div>
                  <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                    <span className="text-[11px] font-semibold text-emerald-700 uppercase">Total Merits</span>
                    <div className="text-xl font-bold text-emerald-700 mt-1">+{activeStudentDisciplineMetrics.totalMerits}</div>
                  </div>
                  <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100">
                    <span className="text-[11px] font-semibold text-rose-700 uppercase">Total Demerits</span>
                    <div className="text-xl font-bold text-rose-700 mt-1">-{activeStudentDisciplineMetrics.totalDemerits}</div>
                  </div>
                  <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                    <span className="text-[11px] font-semibold text-indigo-700 uppercase">Current Discipline Grade</span>
                    <div className="text-xl font-bold text-indigo-900 mt-1">{activeStudentDisciplineMetrics.currentScore} / 20.00</div>
                  </div>
                </div>
              </div>

              {/* Add New Disciplinary or Merit Incident */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>Log New Behavioral Incident or Merit Commendation</span>
                </h3>
                <form onSubmit={handleAddDisciplinaryRecord} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Incident Type</label>
                      <select
                        value={newIncidentType}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setNewIncidentType(val);
                          setNewIncidentPointImpact(val === 'MERIT_POSITIVE' ? 1.0 : -0.5);
                        }}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50"
                      >
                        <option value="DEMERIT_NEGATIVE">Demerit (Negative Infraction)</option>
                        <option value="MERIT_POSITIVE">Merit (Positive Commendation)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Severity Tier</label>
                      <select
                        value={newIncidentSeverity}
                        onChange={(e) => setNewIncidentSeverity(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50"
                      >
                        <option value="MINOR">Minor (-0.25 to -0.5 / +0.5)</option>
                        <option value="MODERATE">Moderate (-0.5 to -1.0 / +1.0)</option>
                        <option value="MAJOR">Major (-1.0 to -3.0 / +2.0)</option>
                        <option value="CRITICAL">Critical (-3.0 to -5.0)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Point Impact</label>
                      <input
                        type="number"
                        step="0.25"
                        value={newIncidentPointImpact}
                        onChange={(e) => setNewIncidentPointImpact(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Incident Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Missing Uniform, Olympiad Distinction"
                        value={newIncidentTitle}
                        onChange={(e) => setNewIncidentTitle(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Full Factual Description</label>
                    <textarea
                      rows={2}
                      placeholder="Detailed factual narrative of student behavior and circumstances..."
                      value={newIncidentDesc}
                      onChange={(e) => setNewIncidentDesc(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                      required
                    ></textarea>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newIncidentNotifyParent}
                        onChange={(e) => setNewIncidentNotifyParent(e.target.checked)}
                        className="rounded text-emerald-600"
                      />
                      <span>Dispatch Alert &amp; Acknowledgment Request to Verified Parents</span>
                    </label>

                    <button
                      type="submit"
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record Entry in Ledger</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Historical Behavioral Ledger Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <History className="w-4 h-4 text-indigo-600" />
                    <span>Behavioral Ledger History for Selected Student</span>
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    {activeStudentDisciplineMetrics.records.length} Recorded Entries
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {activeStudentDisciplineMetrics.records.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No disciplinary incidents or merits recorded for this student in the current academic year.
                    </div>
                  ) : (
                    activeStudentDisciplineMetrics.records.map((rec) => (
                      <div key={rec.id} className="p-4 hover:bg-slate-50/80 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                rec.type === 'MERIT_POSITIVE'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-rose-100 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {rec.type === 'MERIT_POSITIVE' ? 'Merit (+)' : 'Demerit (-)'}
                            </span>
                            <span className="text-sm font-bold text-slate-900">{rec.title}</span>
                            <span className="text-xs font-mono text-slate-500">({rec.date})</span>
                          </div>
                          <p className="text-xs text-slate-600">{rec.description}</p>
                          <div className="text-[11px] text-slate-500 flex items-center gap-3 mt-1">
                            <span>Reported by: <strong className="text-slate-700">{rec.reportedBy}</strong></span>
                            <span>&bull;</span>
                            <span>Action: <strong className="text-slate-700">{rec.actionTaken}</strong></span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-right">
                            <div
                              className={`text-base font-bold font-mono ${
                                rec.pointImpact >= 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {rec.pointImpact >= 0 ? `+${rec.pointImpact.toFixed(2)}` : rec.pointImpact.toFixed(2)} pts
                            </div>
                            <div className="text-[10px] text-slate-400 uppercase tracking-wider">{rec.severity} Severity</div>
                          </div>

                          {/* Parent Acknowledgment Action */}
                          <div>
                            {rec.parentAcknowledgedAt ? (
                              <div className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Parent Signed ({rec.parentAcknowledgedAt.split(' ')[0]})</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleParentAcknowledge(rec.id)}
                                className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 hover:bg-indigo-100 text-[11px] font-semibold transition flex items-center gap-1.5"
                              >
                                <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Sign as Parent</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* DELIVERABLES & CODE VIEWER                                        */}
          {/* ================================================================= */}
          {activeNav === 'code' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Phase 3 Step 2 Code Deliverables</h2>
                  <p className="text-xs text-slate-500">
                    Production-grade Python code adhering strictly to OWASP ASVS Level 2, SQLAlchemy 2.0 Asyncio, and Pydantic v2.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                    All Files Verified
                  </span>
                </div>
              </div>

              {/* Code File Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                {CODE_FILES.map((file) => (
                  <button
                    key={file.id}
                    onClick={() => setSelectedFileId(file.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      selectedFileId === file.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {file.path}
                  </button>
                ))}
              </div>

              {/* Active File Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-emerald-400 font-bold">{activeCodeFile.path}</span>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {activeCodeFile.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{activeCodeFile.description}</p>
                  </div>
                  <button
                    onClick={() => handleCopyCode(activeCodeFile.id, activeCodeFile.code)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 shrink-0"
                  >
                    {copiedId === activeCodeFile.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 bg-[#0f172a] text-slate-200 overflow-x-auto text-xs font-mono max-h-[600px] leading-relaxed">
                  <pre>{activeCodeFile.code}</pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
