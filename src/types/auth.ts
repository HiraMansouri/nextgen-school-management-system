/**
 * NextGen School Management Platform - Authentication & Authorization Types
 * Comprehensive TypeScript definitions for RBAC roles, user profiles, tokens,
 * and Redux client authentication state.
 */

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'VICE_PRINCIPAL' | 'TEACHER' | 'STUDENT' | 'PARENT';

export const USER_ROLES: Record<string, UserRole> = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  VICE_PRINCIPAL: 'VICE_PRINCIPAL',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
  PARENT: 'PARENT',
} as const;

export interface ManagedUser {
  id: string;
  nationalCode: string;
  phoneNumber: string;
  fullName: string;
  email?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  // Role-specific fields
  vicePrincipalType?: 'EDUCATIONAL' | 'DISCIPLINARY' | 'EXECUTIVE';
  teacherSpecialization?: string;
  teacherDegree?: string;
  studentCode?: string;
  classroomName?: string;
  classroomId?: string;
  gradeLevel?: string;
  major?: string;
  linkedStudentIds?: string[];
  linkedStudents?: {
    id: string;
    fullName: string;
    studentCode: string;
    classroomName: string;
    relationshipType: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN';
  }[];
}

export interface StudentProfileBrief {
  id: string;
  studentCode?: string;
  gradeLevelId?: string;
  gradeLevelName?: string;
  nationalCode?: string;
  major?: string;
}

export interface TeacherProfileBrief {
  id: string;
  teacherCode?: string;
  specialization?: string;
  academicDegree?: string;
}

export interface ChildStudentProfile {
  id: string;
  userId: string;
  fullName: string;
  nationalCode: string;
  studentCode?: string;
  gradeLevelName?: string;
  classroomName?: string;
  relationshipType: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN';
}

export interface UserProfile {
  id: string;
  nationalCode: string;
  phoneNumber: string;
  fullName: string;
  email?: string | null;
  role: UserRole;
  isActive: boolean;
  isVerified?: boolean;
  avatarUrl?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  studentProfile?: StudentProfileBrief;
  teacherProfile?: TeacherProfileBrief;
  children?: ChildStudentProfile[];
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface LoginCredentials {
  identifier: string; // National Code or Phone Number
  password: string;
}

export interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  tokenType: string;
  expiresIn: number | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  activeChild: ChildStudentProfile | null; // For PARENT persona
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface ApiErrorResponse {
  detail?: string | { msg?: string; loc?: string[]; type?: string }[];
  message?: string;
  status_code?: number;
}
