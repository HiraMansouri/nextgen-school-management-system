/**
 * NextGen School Management Platform - Teacher Disciplinary & Merit Logger
 * Record positive merits (+ امتیاز) and disciplinary deductions (- نمره انضباط) from 20.00 base,
 * with Formik + Yup validations, parent notification toggles, and detailed incident history.
 */

'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useGetDisciplinaryRecordsQuery,
  useGetStudentDisciplineSummaryQuery,
  useCreateDisciplinaryRecordMutation,
  useGetAvailableStudentsQuery,
} from '@/src/store/api/schoolApi';
import { disciplinaryRecordSchema } from '@/src/validations/academicSchemas';
import {
  AlertTriangle,
  Award,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Sparkles,
  Shield,
  Filter,
  X,
  Users,
} from 'lucide-react';

export default function TeacherDisciplinePage() {
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('cls-1');
  const [filterType, setFilterType] = useState<'ALL' | 'MERIT' | 'DISCIPLINARY'>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries
  const { data: classrooms = [] } = useGetClassroomsQuery();
  const { data: students = [] } = useGetAvailableStudentsQuery();
  const { data: records = [], isLoading: isRecordsLoading } = useGetDisciplinaryRecordsQuery();
  const { data: summaries = [], isLoading: isSummariesLoading } = useGetStudentDisciplineSummaryQuery();

  // Mutation
  const [createRecord, { isLoading: isCreating }] = useCreateDisciplinaryRecordMutation();

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Formik for Merit / Disciplinary Event
  const formik = useFormik({
    initialValues: {
      studentId: students[0]?.id || 'stu-1',
      classroomId: classrooms[0]?.id || 'cls-1',
      incidentType: 'MERIT' as 'MERIT' | 'DISCIPLINARY',
      title: '',
      description: '',
      severity: 'MEDIUM' as const,
      pointImpact: 1.0,
      parentNotified: true,
      incidentDate: '۱۴۰۳/۰۸/۲۶',
    },
    validationSchema: disciplinaryRecordSchema,
    enableReinitialize: true,
    onSubmit: async (values, { resetForm }) => {
      try {
        await createRecord(values).unwrap();
        resetForm();
        setShowCreateModal(false);
        showNotification(
          'success',
          values.incidentType === 'MERIT'
            ? 'تشویق و امتیاز مثبت با موفقیت ثبت شد.'
            : 'مورد انضباطی و کسر نمره با موفقیت ثبت گردید.'
        );
      } catch {
        showNotification('error', 'خطا در ثبت رویداد انضباطی.');
      }
    },
  });

  const filteredRecords = records.filter((r) => {
    if (filterType === 'ALL') return true;
    return r.incidentType === filterType;
  });

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="دفتر انضباطی، ثبت تشویق‌ها و سوابق رفتاری"
        pageSubtitle="پایش نمره انضباطی ۲۰.۰۰ دانش‌آموزان، ثبت لوح‌های تقدیر و گزارش تخلفات همراه با اطلاع‌رسانی خودکار به اولیا"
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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterType('ALL')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterType === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              همه رویدادها ({records.length})
            </button>
            <button
              onClick={() => setFilterType('MERIT')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterType === 'MERIT'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>تشویق‌ها و امتیازات مثبت</span>
            </button>
            <button
              onClick={() => setFilterType('DISCIPLINARY')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterType === 'DISCIPLINARY'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              <span>تذکرات و موارد انضباطی</span>
            </button>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>ثبت تشویق / گزارش انضباطی جدید</span>
          </button>
        </div>

        {/* Two-Column Workbench Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left / Secondary Column: Student Discipline Score Ledger */}
          <div className="lg:col-span-1 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">نمره انضباط جاری (مبنا: ۲۰.۰۰)</h3>
                </div>
                <span className="text-xs text-slate-500 font-semibold">{summaries.length} دانش‌آموز</span>
              </div>

              <div className="space-y-2.5 max-h-[600px] overflow-y-auto custom-scrollbar">
                {isSummariesLoading ? (
                  <div className="p-8 text-center text-slate-400 font-medium">در حال بارگذاری سوابق...</div>
                ) : (
                  summaries.map((s) => (
                    <div
                      key={s.studentId}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-slate-300 transition"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{s.studentName}</p>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500 font-semibold">
                          <span className="text-emerald-700">+{s.meritsCount} تشویق</span>
                          <span>|</span>
                          <span className="text-rose-700">-{s.demeritsCount} تذکر</span>
                        </div>
                      </div>

                      <div className="text-left">
                        <span
                          className={`font-mono text-sm font-black ${
                            s.currentScore >= 19.5
                              ? 'text-emerald-700'
                              : s.currentScore >= 18.0
                              ? 'text-blue-700'
                              : s.currentScore >= 16.0
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {s.currentScore.toFixed(2)}
                        </span>
                        <span className="block text-[10px] text-slate-400">از ۲۰.۰۰</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right / Main Column: Incident Feed Table */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">تاریخچه ثبت وقایع و اقدامات تربیتی</h3>
                <span className="text-xs text-slate-500 font-semibold">{filteredRecords.length} مورد</span>
              </div>

              <div className="divide-y divide-slate-100">
                {isRecordsLoading ? (
                  <div className="p-12 text-center text-slate-400 font-medium">در حال دریافت وقایع...</div>
                ) : filteredRecords.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-medium">
                    موردی با فیلتر انتخابی یافت نشد.
                  </div>
                ) : (
                  filteredRecords.map((rec) => (
                    <div key={rec.id} className="p-4 hover:bg-slate-50/70 transition space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`rounded-xl p-2 shrink-0 ${
                              rec.incidentType === 'MERIT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {rec.incidentType === 'MERIT' ? (
                              <Award className="h-5 w-5" />
                            ) : (
                              <AlertTriangle className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900">{rec.title}</h4>
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                  rec.incidentType === 'MERIT'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {rec.incidentType === 'MERIT'
                                  ? `+${rec.pointImpact.toFixed(2)} نمره تشویقی`
                                  : `${rec.pointImpact.toFixed(2)} کسر انضباط`}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              دانش‌آموز: <strong className="text-slate-700">{rec.studentName}</strong> | کلاس:{' '}
                              {rec.classroomName}
                            </p>
                          </div>
                        </div>

                        <div className="text-left shrink-0 text-slate-400 text-[11px] font-mono">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{rec.incidentDate}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {rec.description}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span>ثبت شده توسط: {rec.recordedBy}</span>
                        {rec.parentNotified && (
                          <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                            <Send className="h-3 w-3" />
                            <span>پیامک به اولیا ارسال شد</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* MODAL: CREATE DISCIPLINARY / MERIT EVENT */}
        {/* ------------------------------------------------------------------ */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <Shield className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">ثبت واقعه انضباطی یا تشویقی</h3>
                </div>
                <button onClick={() => setShowCreateModal(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={formik.handleSubmit} className="mt-4 space-y-4">
                {/* Type toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع واقعه:</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        formik.setFieldValue('incidentType', 'MERIT');
                        formik.setFieldValue('pointImpact', 1.0);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition border ${
                        formik.values.incidentType === 'MERIT'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Award className="h-4 w-4 text-emerald-600" />
                      <span>تشویق و امتیاز مثبت (+)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        formik.setFieldValue('incidentType', 'DISCIPLINARY');
                        formik.setFieldValue('pointImpact', -0.5);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition border ${
                        formik.values.incidentType === 'DISCIPLINARY'
                          ? 'border-rose-500 bg-rose-50 text-rose-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      <span>مورد انضباطی و کسر نمره (-)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">انتخاب دانش‌آموز:</label>
                    <select
                      name="studentId"
                      value={formik.values.studentId}
                      onChange={formik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">میزان اثرگذاری بر نمره:</label>
                    <input
                      type="number"
                      step="0.25"
                      name="pointImpact"
                      value={formik.values.pointImpact}
                      onChange={formik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden text-center"
                    />
                    {formik.touched.pointImpact && formik.errors.pointImpact && (
                      <p className="mt-1 text-[11px] text-rose-600 font-semibold">{formik.errors.pointImpact}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">عنوان رویداد:</label>
                  <input
                    type="text"
                    name="title"
                    value={formik.values.title}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="مثال: کسب مقام در مسابقات علمی، یا غیبت بدون هماهنگی..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  {formik.touched.title && formik.errors.title && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{formik.errors.title}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">شرح و جزئیات ماوقع:</label>
                  <textarea
                    rows={3}
                    name="description"
                    value={formik.values.description}
                    onChange={formik.handleChange}
                    placeholder="توضیحات تکمیلی واقعه جهت ثبت در پرونده انضباطی..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  {formik.touched.description && formik.errors.description && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{formik.errors.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="notifyParents"
                    name="parentNotified"
                    checked={formik.values.parentNotified}
                    onChange={formik.handleChange}
                    className="h-4 w-4 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="notifyParents" className="text-xs font-semibold text-slate-700">
                    ارسال خودکار پیامک اطلاع‌رسانی به ولی دانش‌آموز
                  </label>
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isCreating ? 'در حال ثبت...' : 'ثبت قطعی رویداد'}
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
      </DashboardLayout>
    </RoleGuard>
  );
}
