/**
 * NextGen School Management Platform - Academic & Assessment Types
 * High-precision TypeScript definitions for Classrooms, Subjects, Teacher Allocations,
 * Attendance Sheets, Iranian 0-20 Gradebook, Disciplinary Ledgers, and Official Report Cards.
 */

export interface Classroom {
  id: string;
  name: string;
  gradeLevel: string; // e.g. "پایه دوازدهم"
  stream: 'MATHEMATICS' | 'EXPERIMENTAL_SCIENCES' | 'HUMANITIES' | 'GENERAL';
  academicYear: string; // e.g. "۱۴۰۳-۱۴۰۴"
  capacity: number;
  enrolledCount: number;
  roomNumber?: string;
  isActive: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number; // 1 to 4 units
  gradeLevel: string;
  isOptional: boolean;
  description?: string;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  teacherName: string;
  classroomId: string;
  classroomName: string;
  subjectId: string;
  subjectName: string;
  weeklyHours: number;
}

export interface StudentEnrollment {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  nationalCode: string;
  classroomId: string;
  classroomName: string;
  enrolledAt: string;
  status: 'ACTIVE' | 'TRANSFERRED' | 'EXPELLED';
}

export interface Assignment {
  id: string;
  classroomId: string;
  classroomName: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  maxScore: number; // 0.00 - 20.00
  dueDate: string;
  allowLateSubmissions: boolean;
  submissionsCount: number;
  totalStudents: number;
  attachmentUrl?: string;
  status: 'ACTIVE' | 'ARCHIVED' | 'DRAFT';
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  submittedAt: string;
  isLate: boolean;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  score?: number | null; // 0.00 - 20.00
  qualitativeFeedback?: string | null;
  gradedAt?: string | null;
  gradedBy?: string | null;
}

export type AttendanceStatus =
  | 'PRESENT' // حاضر
  | 'EXCUSED_ABSENCE' // غایب موجه
  | 'UNEXCUSED_ABSENCE' // غایب غیرموجه
  | 'TARDY'; // تأخیر ورود

export interface AttendanceStudentEntry {
  studentId: string;
  studentName: string;
  studentCode: string;
  nationalCode: string;
  status: AttendanceStatus;
  tardyMinutes?: number;
  excuseNote?: string;
}

export interface AttendanceSheetResponse {
  classroomId: string;
  classroomName: string;
  date: string;
  periodNumber: number;
  totalStudents: number;
  presentCount: number;
  excusedCount: number;
  unexcusedCount: number;
  tardyCount: number;
  records: AttendanceStudentEntry[];
}

export type DisciplinaryIncidentType = 'MERIT' | 'DISCIPLINARY';
export type DisciplinarySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface DisciplinaryRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  classroomId: string;
  classroomName: string;
  incidentType: DisciplinaryIncidentType;
  title: string;
  description: string;
  severity: DisciplinarySeverity;
  pointImpact: number; // e.g. -0.5, -1.0, +1.0
  parentNotified: boolean;
  incidentDate: string;
  recordedBy: string;
  createdAt: string;
}

export interface StudentDisciplineSummary {
  studentId: string;
  studentName: string;
  studentCode: string;
  baseScore: number; // 20.00
  currentScore: number; // e.g. 19.50
  meritsCount: number;
  demeritsCount: number;
  lastIncidentDate?: string;
}

export interface StudentContinuousGrade {
  studentId: string;
  studentName: string;
  studentCode: string;
  midterm1Score: number | null; // مستمر نوبت اول (۰-۲۰)
  final1Score: number | null; // پایانی نوبت اول (۰-۲۰)
  midterm2Score: number | null; // مستمر نوبت دوم (۰-۲۰)
  final2Score: number | null; // پایانی نوبت دوم (۰-۲۰)
  averageScore?: number | null;
}

export interface ContinuousGradebookResponse {
  classroomId: string;
  classroomName: string;
  subjectId: string;
  subjectName: string;
  teacherName: string;
  academicYear: string;
  grades: StudentContinuousGrade[];
}

export type TermType = 'TERM_1' | 'TERM_2' | 'ANNUAL';

export interface StudentReportCard {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  nationalCode: string;
  classroomId: string;
  classroomName: string;
  term: TermType;
  academicYear: string;
  subjectGrades: {
    subjectId: string;
    subjectName: string;
    credits: number;
    score: number;
  }[];
  weightedGPA: number;
  disciplineGrade: number; // نمره انضباط از ۲۰
  rankInClass: number;
  totalStudentsInClass: number;
  status: 'PASSED' | 'FAILED' | 'CONDITIONAL';
  isLocked: boolean;
  issuedAt: string;
}
