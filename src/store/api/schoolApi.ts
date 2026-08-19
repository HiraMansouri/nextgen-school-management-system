/**
 * NextGen School Management Platform - School & Academic RTK Query API
 * Extends baseApi with endpoints for Classrooms, Subjects, Teacher Allocations,
 * Attendance Batches, Assignments & Submissions, 0-20 Continuous Gradebook,
 * Disciplinary Ledgers, and Official Report Card (Karnameh) Generation.
 */

import { baseApi } from './baseApi';
import {
  Classroom,
  Subject,
  TeacherAssignment,
  StudentEnrollment,
  Assignment,
  AssignmentSubmission,
  AttendanceSheetResponse,
  DisciplinaryRecord,
  StudentDisciplineSummary,
  ContinuousGradebookResponse,
  StudentReportCard,
} from '@/src/types/academic';
import { UserProfile } from '@/src/types/auth';

export interface ClassroomFilters {
  academicYear?: string;
  gradeLevel?: string;
  stream?: string;
}

export interface AttendanceSheetParams {
  classroomId: string;
  date: string;
  periodNumber: number;
}

export interface ContinuousGradebookParams {
  classroomId: string;
  subjectId: string;
}

export const schoolApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ------------------------------------------------------------------------
    // 1. CLASSROOMS & SECTIONS
    // ------------------------------------------------------------------------
    getClassrooms: builder.query<Classroom[], ClassroomFilters | void>({
      query: (params) => ({
        url: '/academics/classrooms',
        params: params || undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Classroom' as const, id })),
              { type: 'Classroom', id: 'LIST' },
            ]
          : [{ type: 'Classroom', id: 'LIST' }],
    }),

    createClassroom: builder.mutation<Classroom, Partial<Classroom>>({
      query: (body) => ({
        url: '/academics/classrooms',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Classroom', id: 'LIST' }, 'Academic'],
    }),

    updateClassroom: builder.mutation<Classroom, { id: string; data: Partial<Classroom> }>({
      query: ({ id, data }) => ({
        url: `/academics/classrooms/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Classroom', id }, { type: 'Classroom', id: 'LIST' }],
    }),

    deleteClassroom: builder.mutation<{ success: boolean; id: string }, string>({
      query: (id) => ({
        url: `/academics/classrooms/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Classroom', id: 'LIST' }],
    }),

    // ------------------------------------------------------------------------
    // 2. SUBJECTS & CURRICULUM
    // ------------------------------------------------------------------------
    getSubjects: builder.query<Subject[], { gradeLevel?: string } | void>({
      query: (params) => ({
        url: '/academics/subjects',
        params: params || undefined,
      }),
      providesTags: ['Academic'],
    }),

    createSubject: builder.mutation<Subject, Partial<Subject>>({
      query: (body) => ({
        url: '/academics/subjects',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Academic'],
    }),

    // ------------------------------------------------------------------------
    // 3. TEACHER ALLOCATIONS
    // ------------------------------------------------------------------------
    getTeacherAssignments: builder.query<TeacherAssignment[], { classroomId?: string; teacherId?: string } | void>({
      query: (params) => ({
        url: '/academics/teacher-assignments',
        params: params || undefined,
      }),
      providesTags: ['Academic', 'Classroom'],
    }),

    createTeacherAssignment: builder.mutation<TeacherAssignment, { teacherId: string; classroomId: string; subjectId: string; weeklyHours: number }>({
      query: (body) => ({
        url: '/academics/teacher-assignments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Academic', 'Classroom'],
    }),

    deleteTeacherAssignment: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({
        url: `/academics/teacher-assignments/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Academic', 'Classroom'],
    }),

    // ------------------------------------------------------------------------
    // 4. STUDENT ENROLLMENTS & DIRECTORY
    // ------------------------------------------------------------------------
    getEnrollments: builder.query<StudentEnrollment[], { classroomId?: string }>({
      query: (params) => ({
        url: '/academics/enrollments',
        params,
      }),
      providesTags: ['Classroom', 'User'],
    }),

    bulkEnrollStudents: builder.mutation<{ enrolledCount: number; classroomId: string }, { classroomId: string; studentIds: string[] }>({
      query: (body) => ({
        url: '/academics/enrollments/bulk',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Classroom', id: 'LIST' }, 'User'],
    }),

    getAvailableStudents: builder.query<UserProfile[], { search?: string; unassignedOnly?: boolean } | void>({
      query: (params) => ({
        url: '/users/students',
        params: params || undefined,
      }),
      providesTags: ['User'],
    }),

    getTeachersList: builder.query<UserProfile[], void>({
      query: () => '/users/teachers',
      providesTags: ['User'],
    }),

    // ------------------------------------------------------------------------
    // 5. ATTENDANCE REGISTRATION
    // ------------------------------------------------------------------------
    getAttendanceSheet: builder.query<AttendanceSheetResponse, AttendanceSheetParams>({
      query: (params) => ({
        url: '/attendance/sheet',
        params,
      }),
      providesTags: ['Attendance'],
    }),

    saveBatchAttendance: builder.mutation<
      AttendanceSheetResponse,
      {
        classroomId: string;
        date: string;
        periodNumber: number;
        records: { studentId: string; status: string; tardyMinutes?: number; excuseNote?: string }[];
      }
    >({
      query: (body) => ({
        url: '/attendance/batch',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance'],
    }),

    // ------------------------------------------------------------------------
    // 6. ASSIGNMENTS & HOMEWORK DESK
    // ------------------------------------------------------------------------
    getAssignments: builder.query<Assignment[], { classroomId?: string; teacherId?: string } | void>({
      query: (params) => ({
        url: '/assignments',
        params: params || undefined,
      }),
      providesTags: ['Assessment'],
    }),

    getAssignmentById: builder.query<Assignment, string>({
      query: (id) => `/assignments/${id}`,
      providesTags: (result, error, id) => [{ type: 'Assessment', id }],
    }),

    createAssignment: builder.mutation<Assignment, Partial<Assignment>>({
      query: (body) => ({
        url: '/assignments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Assessment'],
    }),

    deleteAssignment: builder.mutation<{ success: boolean; id: string }, string>({
      query: (id) => ({
        url: `/assignments/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Assessment'],
    }),

    getSubmissions: builder.query<AssignmentSubmission[], string>({
      query: (assignmentId) => `/assignments/${assignmentId}/submissions`,
      providesTags: (result, error, assignmentId) => [{ type: 'Assessment', id: `SUBMISSIONS_${assignmentId}` }],
    }),

    gradeSubmission: builder.mutation<
      AssignmentSubmission,
      { submissionId: string; assignmentId: string; score: number; qualitativeFeedback?: string }
    >({
      query: ({ submissionId, score, qualitativeFeedback }) => ({
        url: `/assignments/submissions/${submissionId}/grade`,
        method: 'POST',
        body: { score, qualitativeFeedback },
      }),
      invalidatesTags: (result, error, { assignmentId }) => [
        { type: 'Assessment', id: `SUBMISSIONS_${assignmentId}` },
        'Assessment',
      ],
    }),

    // ------------------------------------------------------------------------
    // 7. DISCIPLINARY & MERIT LEDGER
    // ------------------------------------------------------------------------
    getDisciplinaryRecords: builder.query<DisciplinaryRecord[], { classroomId?: string; studentId?: string } | void>({
      query: (params) => ({
        url: '/discipline/records',
        params: params || undefined,
      }),
      providesTags: ['Discipline'],
    }),

    getStudentDisciplineSummary: builder.query<StudentDisciplineSummary[], { classroomId?: string } | void>({
      query: (params) => ({
        url: '/discipline/summary',
        params: params || undefined,
      }),
      providesTags: ['Discipline'],
    }),

    createDisciplinaryRecord: builder.mutation<DisciplinaryRecord, Partial<DisciplinaryRecord>>({
      query: (body) => ({
        url: '/discipline/records',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Discipline'],
    }),

    // ------------------------------------------------------------------------
    // 8. CONTINUOUS ASSESSMENT GRADEBOOK (0-20 SCALE)
    // ------------------------------------------------------------------------
    getContinuousGradebook: builder.query<ContinuousGradebookResponse, ContinuousGradebookParams>({
      query: (params) => ({
        url: '/grades/continuous',
        params,
      }),
      providesTags: ['Assessment'],
    }),

    saveContinuousGradebook: builder.mutation<
      ContinuousGradebookResponse,
      {
        classroomId: string;
        subjectId: string;
        grades: {
          studentId: string;
          midterm1Score: number | null;
          final1Score: number | null;
          midterm2Score: number | null;
          final2Score: number | null;
        }[];
      }
    >({
      query: (body) => ({
        url: '/grades/continuous',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Assessment'],
    }),

    // ------------------------------------------------------------------------
    // 9. REPORT CARDS (KARNAMEH) & ANNUAL EVALUATION
    // ------------------------------------------------------------------------
    getReportCards: builder.query<StudentReportCard[], { classroomId?: string; term?: string } | void>({
      query: (params) => ({
        url: '/grades/report-cards',
        params: params || undefined,
      }),
      providesTags: ['Assessment'],
    }),

    generateReportCards: builder.mutation<{ generatedCount: number; message: string }, { classroomId: string; term: string }>({
      query: (body) => ({
        url: '/grades/report-cards/generate',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Assessment'],
    }),

    toggleReportCardLock: builder.mutation<StudentReportCard, { id: string; isLocked: boolean }>({
      query: ({ id, isLocked }) => ({
        url: `/grades/report-cards/${id}/lock`,
        method: 'PATCH',
        body: { isLocked },
      }),
      invalidatesTags: ['Assessment'],
    }),
  }),
});

export const {
  // Classrooms
  useGetClassroomsQuery,
  useCreateClassroomMutation,
  useUpdateClassroomMutation,
  useDeleteClassroomMutation,

  // Subjects
  useGetSubjectsQuery,
  useCreateSubjectMutation,

  // Allocations
  useGetTeacherAssignmentsQuery,
  useCreateTeacherAssignmentMutation,
  useDeleteTeacherAssignmentMutation,

  // Enrollments
  useGetEnrollmentsQuery,
  useBulkEnrollStudentsMutation,
  useGetAvailableStudentsQuery,
  useGetTeachersListQuery,

  // Attendance
  useGetAttendanceSheetQuery,
  useSaveBatchAttendanceMutation,

  // Assignments
  useGetAssignmentsQuery,
  useGetAssignmentByIdQuery,
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
  useGetSubmissionsQuery,
  useGradeSubmissionMutation,

  // Discipline
  useGetDisciplinaryRecordsQuery,
  useGetStudentDisciplineSummaryQuery,
  useCreateDisciplinaryRecordMutation,

  // Gradebook
  useGetContinuousGradebookQuery,
  useSaveContinuousGradebookMutation,

  // Report Cards
  useGetReportCardsQuery,
  useGenerateReportCardsMutation,
  useToggleReportCardLockMutation,
} = schoolApi;
