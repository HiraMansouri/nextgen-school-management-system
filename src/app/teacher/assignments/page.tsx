/**
 * NextGen School Management Platform - Teacher Assignment Hub & Grading Desk
 * Complete homework creation with Formik + Yup, Iranian 0-20 score boundaries,
 * student submission evaluation desk, and qualitative feedback logger.
 */

'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useGetSubjectsQuery,
  useGetAssignmentsQuery,
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
  useGetSubmissionsQuery,
  useGradeSubmissionMutation,
} from '@/src/store/api/schoolApi';
import { assignmentCreateSchema, submissionGradeSchema } from '@/src/validations/academicSchemas';
import { Assignment, AssignmentSubmission } from '@/src/types/academic';
import {
  BookOpen,
  Plus,
  Trash2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Award,
  MessageSquare,
  Sparkles,
  X,
  ChevronLeft,
} from 'lucide-react';

export default function TeacherAssignmentsPage() {
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries
  const { data: classrooms = [] } = useGetClassroomsQuery();
  const { data: subjects = [] } = useGetSubjectsQuery();
  const { data: assignments = [], isLoading: isAssignmentsLoading } = useGetAssignmentsQuery();
  const { data: submissions = [], isLoading: isSubmissionsLoading } = useGetSubmissionsQuery(
    selectedAssignment?.id || '',
    { skip: !selectedAssignment }
  );

  // Mutations
  const [createAssignment, { isLoading: isCreating }] = useCreateAssignmentMutation();
  const [deleteAssignment] = useDeleteAssignmentMutation();
  const [gradeSubmission, { isLoading: isGrading }] = useGradeSubmissionMutation();

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Create Assignment Formik
  const assignmentFormik = useFormik({
    initialValues: {
      classroomId: classrooms[0]?.id || 'cls-1',
      subjectId: subjects[0]?.id || 'sub-1',
      title: '',
      description: '',
      maxScore: 20,
      dueDate: '۱۴۰۳/۰۹/۱۵',
      allowLateSubmissions: true,
    },
    validationSchema: assignmentCreateSchema,
    enableReinitialize: true,
    onSubmit: async (values, { resetForm }) => {
      try {
        await createAssignment(values).unwrap();
        resetForm();
        setShowCreateModal(false);
        showNotification('success', `تکلیف «${values.title}» با موفقیت تعریف شد.`);
      } catch {
        showNotification('error', 'خطا در ثبت تکلیف آموزشی.');
      }
    },
  });

  // Grade Formik
  const gradeFormik = useFormik({
    initialValues: {
      score: gradingSubmission?.score ?? 20,
      qualitativeFeedback: gradingSubmission?.qualitativeFeedback || '',
    },
    validationSchema: submissionGradeSchema,
    enableReinitialize: true,
    onSubmit: async (values) => {
      if (!gradingSubmission || !selectedAssignment) return;
      try {
        await gradeSubmission({
          submissionId: gradingSubmission.id,
          assignmentId: selectedAssignment.id,
          score: Number(values.score),
          qualitativeFeedback: values.qualitativeFeedback || undefined,
        }).unwrap();

        setGradingSubmission(null);
        showNotification('success', `نمره ${values.score} از ۲۰ برای دانش‌آموز ثبت گردید.`);
      } catch {
        showNotification('error', 'خطا در ثبت نمره ارزیابی.');
      }
    },
  });

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز تکالیف، پروژه‌ها و ارزیابی تمرینات"
        pageSubtitle="تعریف سرفصل‌های تمرینی، دریافت فایل‌های حل تمرین دانش‌آموزان و ثبت نمرات بر مبنای نظام ۲۰ نمره‌ای"
      >
        {/* Status Toast */}
        {statusMessage && (
          <div
            className={`mb-6 flex items-center justify-between rounded-2xl p-4 shadow-sm transition animate-in fade-in ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <p className="text-sm font-bold">{statusMessage.text}</p>
            </div>
            <button onClick={() => setStatusMessage(null)} className="rounded-lg p-1 hover:bg-black/5">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Top Control Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {selectedAssignment ? (
                <button
                  onClick={() => setSelectedAssignment(null)}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition"
                >
                  <ChevronLeft className="h-4 w-4 rotate-180" />
                  <span>بازگشت به فهرست تمام تکالیف</span>
                </button>
              ) : (
                'فهرست تکالیف و فعالیت‌های درسی فعال'
              )}
            </h2>
          </div>

          {!selectedAssignment && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
            >
              <Plus className="h-4 w-4" />
              <span>تعریف تکلیف جدید</span>
            </button>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* VIEW 1: ASSIGNMENTS LIST CARDS */}
        {/* ------------------------------------------------------------------ */}
        {!selectedAssignment && (
          <div className="space-y-4">
            {isAssignmentsLoading ? (
              <div className="p-12 text-center text-slate-400 font-medium">در حال دریافت تکالیف...</div>
            ) : assignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-700">هیچ تکلیفی تعریف نشده است.</p>
                <p className="mt-1 text-xs text-slate-400">با کلیک روی «تعریف تکلیف جدید» تمرینات را آغاز کنید.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignments.map((asg) => (
                  <div
                    key={asg.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          {asg.subjectName}
                        </span>
                        <button
                          onClick={() => deleteAssignment(asg.id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                          title="حذف تکلیف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <h3 className="mt-2 text-sm font-bold text-slate-900 line-clamp-2">{asg.title}</h3>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {asg.description}
                      </p>

                      <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">کلاس آموزشی:</span>
                          <span className="font-semibold text-slate-800">{asg.classroomName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">بارم نمره:</span>
                          <span className="font-bold text-blue-700 font-mono">حداکثر {asg.maxScore} نمره</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">مهلت تحویل:</span>
                          <span className="font-semibold text-slate-800 font-mono flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {asg.dueDate}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-slate-500 font-semibold">پاسخ‌های دریافتی:</span>
                        <span className="font-bold text-emerald-700">
                          {asg.submissionsCount} از {asg.totalStudents} نفر
                        </span>
                      </div>

                      <button
                        onClick={() => setSelectedAssignment(asg)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-xs"
                      >
                        <Award className="h-4 w-4" />
                        <span>میز تصحیح و ثبت نمرات</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* VIEW 2: SUBMISSIONS DESK FOR SELECTED ASSIGNMENT */}
        {/* ------------------------------------------------------------------ */}
        {selectedAssignment && (
          <div className="space-y-4">
            {/* Header info card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                    {selectedAssignment.subjectName} | {selectedAssignment.classroomName}
                  </span>
                  <h2 className="mt-1 text-base font-bold text-slate-900">{selectedAssignment.title}</h2>
                  <p className="mt-1 text-xs text-slate-600">{selectedAssignment.description}</p>
                </div>
                <div className="text-left bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <p className="text-xs text-slate-500 font-medium">حداکثر بارم آزمون</p>
                  <p className="text-lg font-black text-blue-700 font-mono">۲۰.۰۰ نمره</p>
                </div>
              </div>
            </div>

            {/* Submissions Table */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">
                  فهرست تمرین‌های ارسالی دانش‌آموزان ({submissions.length} مورد)
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">نام و نام خانوادگی</th>
                      <th className="px-4 py-3">زمان ارسال</th>
                      <th className="px-4 py-3">فایل حل تمرین</th>
                      <th className="px-4 py-3">وضعیت نمره (۰-۲۰)</th>
                      <th className="px-4 py-3">بازخورد کیفی دبیر</th>
                      <th className="px-4 py-3 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isSubmissionsLoading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-medium">
                          در حال بارگذاری ارسال‌ها...
                        </td>
                      </tr>
                    ) : submissions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-medium">
                          هنوز پاسخی برای این تکلیف ارسال نشده است.
                        </td>
                      </tr>
                    ) : (
                      submissions.map((subm) => (
                        <tr key={subm.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-4 py-3 font-bold text-slate-900">{subm.studentName}</td>
                          <td className="px-4 py-3">
                            <span className="font-mono text-slate-600">{subm.submittedAt}</span>
                            {subm.isLate && (
                              <span className="mr-2 inline-block rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                                با تأخیر
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <a
                              href={subm.fileUrl || '#'}
                              onClick={(e) => {
                                e.preventDefault();
                                showNotification('success', `دریافت فایل ${subm.fileName || 'تمرین'}`);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 hover:bg-slate-200 transition font-semibold"
                            >
                              <FileText className="h-3.5 w-3.5 text-blue-600" />
                              <span className="font-mono text-[11px]">{subm.fileName || 'دانلود پاسخ'}</span>
                            </a>
                          </td>
                          <td className="px-4 py-3">
                            {subm.score !== null && subm.score !== undefined ? (
                              <span className="font-black text-sm text-emerald-700 font-mono">
                                {subm.score.toFixed(2)} از ۲۰
                              </span>
                            ) : (
                              <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                                در انتظار تصحیح
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
                            {subm.qualitativeFeedback || '---'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => setGradingSubmission(subm)}
                              className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
                            >
                              {subm.score !== null ? 'ویرایش نمره' : 'تصحیح و ثبت نمره'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 1: CREATE ASSIGNMENT */}
        {/* ------------------------------------------------------------------ */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <BookOpen className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">تعریف تکلیف و تمرین جدید</h3>
                </div>
                <button onClick={() => setShowCreateModal(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={assignmentFormik.handleSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">انتخاب کلاس:</label>
                    <select
                      name="classroomId"
                      value={assignmentFormik.values.classroomId}
                      onChange={assignmentFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">عنوان درس:</label>
                    <select
                      name="subjectId"
                      value={assignmentFormik.values.subjectId}
                      onChange={assignmentFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">عنوان تکلیف:</label>
                  <input
                    type="text"
                    name="title"
                    value={assignmentFormik.values.title}
                    onChange={assignmentFormik.handleChange}
                    onBlur={assignmentFormik.handleBlur}
                    placeholder="مثال: حل مسائل فصل سوم فیزیک - القای مغناطیسی"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  {assignmentFormik.touched.title && assignmentFormik.errors.title && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{assignmentFormik.errors.title}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">شرح و دستورالعمل حل:</label>
                  <textarea
                    rows={3}
                    name="description"
                    value={assignmentFormik.values.description}
                    onChange={assignmentFormik.handleChange}
                    placeholder="توضیحات و راهنمای تکمیلی تکلیف..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">حداکثر بارم (۰ تا ۲۰):</label>
                    <input
                      type="number"
                      name="maxScore"
                      value={assignmentFormik.values.maxScore}
                      onChange={assignmentFormik.handleChange}
                      min="1"
                      max="20"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">مهلت تحویل (تاریخ شمسی):</label>
                    <input
                      type="text"
                      name="dueDate"
                      value={assignmentFormik.values.dueDate}
                      onChange={assignmentFormik.handleChange}
                      placeholder="۱۴۰۳/۰۹/۲۰"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="allowLate"
                    name="allowLateSubmissions"
                    checked={assignmentFormik.values.allowLateSubmissions}
                    onChange={assignmentFormik.handleChange}
                    className="h-4 w-4 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="allowLate" className="text-xs font-semibold text-slate-700">
                    امکان ارسال با تأخیر (پس از پایان موعد مقرر) مجاز باشد
                  </label>
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isCreating ? 'در حال ثبت تکلیف...' : 'انتشار و تعریف تکلیف'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 2: GRADING WORKBENCH */}
        {/* ------------------------------------------------------------------ */}
        {gradingSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Award className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">
                    تصحیح و ثبت نمره برای {gradingSubmission.studentName}
                  </h3>
                </div>
                <button onClick={() => setGradingSubmission(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={gradeFormik.handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">نمره ارزشیابی (از ۰.۰۰ تا ۲۰.۰۰):</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="20"
                    name="score"
                    value={gradeFormik.values.score}
                    onChange={gradeFormik.handleChange}
                    onBlur={gradeFormik.handleBlur}
                    placeholder="مثال: ۱۹.۵۰"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm font-black font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden text-center"
                  />
                  {gradeFormik.touched.score && gradeFormik.errors.score && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{gradeFormik.errors.score}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">بازخورد تشریحی و کیفی دبیر:</label>
                  <textarea
                    rows={3}
                    name="qualitativeFeedback"
                    value={gradeFormik.values.qualitativeFeedback}
                    onChange={gradeFormik.handleChange}
                    placeholder="نقاط قوت پاسخ، اشتباهات رایج یا توصیه‌های آموزشی..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isGrading}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                  >
                    {isGrading ? 'در حال ثبت نمره...' : 'تأیید و ثبت نمره'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradingSubmission(null)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
