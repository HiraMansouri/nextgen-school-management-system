/**
 * NextGen School Management Platform - Portals & Interactive Types
 * Types for Student/Parent Dashboards, Timetable, Exams, Virtual Lab, In-App Chat, and LiveKit WebRTC Classroom.
 */

import { UserRole } from './auth';

export interface TimetablePeriod {
  id: string;
  periodNumber: number; // 1 to 4
  startTime: string; // e.g. "07:45"
  endTime: string; // e.g. "09:15"
  subjectId: string;
  subjectName: string;
  teacherName: string;
  roomNumber?: string;
  isLiveClass?: boolean;
  liveSessionId?: string;
  isCancelled?: boolean;
  cancellationReason?: string;
  isSubstitute?: boolean;
  originalTeacherName?: string;
}

export interface TimetableDay {
  dayName: string; // شنبه, یکشنبه, etc.
  dayCode: 'SAT' | 'SUN' | 'MON' | 'TUE' | 'WED' | 'THU';
  isHoliday?: boolean;
  periods: TimetablePeriod[];
}

export interface ExamQuestion {
  id: string;
  questionNumber: number;
  type: 'MULTIPLE_CHOICE' | 'DESCRIPTIVE';
  text: string;
  options?: string[]; // for multiple choice
  correctOptionIndex?: number;
  points: number;
  diagramUrl?: string;
}

export interface StudentExam {
  id: string;
  title: string;
  subjectName: string;
  teacherName: string;
  className: string;
  durationMinutes: number;
  totalQuestions: number;
  totalScore: number;
  startTime: string; // Persian date/time
  endTime: string;
  status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
  studentScore?: number | null;
  studentPercentage?: number | null;
  classAverage?: number | null;
  questions: ExamQuestion[];
  instructions?: string[];
}

export interface VirtualExperiment {
  id: string;
  category: 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY';
  title: string;
  persianTitle: string;
  subtitle: string;
  iconName: string;
  difficulty: 'مقدماتی' | 'متوسط' | 'پیشرفته';
  estimatedTime: string;
  gradeLevel: string;
  theorySummary: string;
  learningObjectives: string[];
}

export type ChatRoomType = 'ANNOUNCEMENT_CHANNEL' | 'CLASS_GROUP' | 'DIRECT_MESSAGE' | 'DIRECT_TEACHER';

export interface ChatMessage {
  id: string;
  roomId?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderAvatar?: string;
  content: string;
  timestamp: string;
  isDelivered?: boolean;
  isRead?: boolean;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'IMAGE' | 'PDF' | 'AUDIO' | 'FILE';
  isPinned?: boolean;
  replyTo?: {
    id: string;
    senderName: string;
    content: string;
  };
}

export interface ChatRoom {
  id: string;
  title?: string;
  name: string;
  type: ChatRoomType;
  description?: string;
  avatar?: string;
  subjectName?: string;
  className?: string;
  memberCount?: number;
  unreadCount: number;
  lastMessage?: {
    id?: string;
    senderId?: string;
    senderRole?: UserRole;
    content: string;
    timestamp: string;
    senderName: string;
    isDelivered?: boolean;
    isRead?: boolean;
  };
  isReadOnlyForStudentsAndParents?: boolean;
  isOnline?: boolean;
}

export interface LiveClassParticipant {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
  isMuted: boolean;
  isVideoOn: boolean;
  isHandRaised: boolean;
  connectionQuality: 'EXCELLENT' | 'GOOD' | 'POOR';
  joinedAt: string;
}

export interface LiveClassSession {
  sessionId: string;
  title: string;
  subjectName: string;
  teacherName: string;
  className: string;
  startedAt: string;
  scheduledDurationMinutes: number;
  participants: LiveClassParticipant[];
  isScreenSharing: boolean;
  screenSharerName?: string;
  isRecording: boolean;
}
