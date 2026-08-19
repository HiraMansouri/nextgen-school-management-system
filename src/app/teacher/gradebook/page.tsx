/**
 * NextGen School Management Platform - Teacher Continuous Assessment Gradebook
 * Continuous 0.00-20.00 grading matrix for Midterms & Finals, real-time live average computation,
 * out-of-bounds input protection, and optimistic batch mutations.
 */

'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useGetSubjectsQuery,
  useGetContinuousGradebookQuery,
  useSaveContinuousGradebookMutation,
} from '@/src/store/api/schoolApi';
import { StudentContinuousGrade } from '@/src/types/academic';
import { normalizePersianDigits } from '@/src/validations/authSchema';
import {
  FileSpreadsheet,
  Save,
  CheckCircle2,
  AlertCircle,
  Calculator,
  TrendingUp,
  Sparkles,
  Award,
  X,
  RotateCcw,
} from 'lucide-react';

export default function TeacherGradebookPage() {
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('cls-1');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('sub-1');
  const [overrides, setOverrides] = useState<Record<string, Partial<StudentContinuousGrade>>>({});
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries
  const { data: classrooms = [] } = useGetClassroomsQuery();
  const { data: subjects = [] } = useGetSubjectsQuery();
  const { data: gradebookData, isLoading: isGradebookLoading } = useGetContinuousGradebookQuery({
    classroomId: selectedClassroomId,
    subjectId: selectedSubjectId,
  });

  // Mutations
  const [saveGrades, { isLoading: isSaving }] = useSaveContinuousGradebookMutation();

  const handleClassroomChange = (clsId: string) => {
    setSelectedClassroomId(clsId);
    setOverrides({});
  };

  const handleSubjectChange = (subId: string) => {
    setSelectedSubjectId(subId);
    setOverrides({});
  };

  // Derive consolidated grades
  const grades: StudentContinuousGrade[] = React.useMemo(() => {
    if (!gradebookData?.grades) return [];
    return gradebookData.grades.map((g) => {
      const ov = overrides[g.studentId] || {};
      const merged: StudentContinuousGrade = {
        ...g,
        midterm1Score: ov.midterm1Score !== undefined ? ov.midterm1Score : g.midterm1Score,
        final1Score: ov.final1Score !== undefined ? ov.final1Score : g.final1Score,
        midterm2Score: ov.midterm2Score !== undefined ? ov.midterm2Score : g.midterm2Score,
        final2Score: ov.final2Score !== undefined ? ov.final2Score : g.final2Score,
      };

      const validScores = [
        merged.midterm1Score,
        merged.final1Score,
        merged.midterm2Score,
        merged.final2Score,
      ].filter((v): v is number => typeof v === 'number' && !isNaN(v));

      merged.averageScore =
        validScores.length > 0
          ? Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 100) / 100
          : null;

      return merged;
    });
  }, [gradebookData, overrides]);

  const hasChanges = Object.keys(overrides).length > 0;

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Cell Change Handler with Live Average Calculation
  const handleScoreChange = (
    studentId: string,
    field: 'midterm1Score' | 'final1Score' | 'midterm2Score' | 'final2Score',
    valueStr: string
  ) => {
    const cleanStr = normalizePersianDigits(valueStr.trim());
    const parsed = cleanStr === '' ? null : isNaN(Number(cleanStr)) ? null : Number(cleanStr);
    setOverrides((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: parsed,
      },
    }));
  };

  // Batch Save to Backend
  const handleSaveAll = async () => {
    // Validate bounds
    let hasInvalid = false;
    grades.forEach((g) => {
      [g.midterm1Score, g.final1Score, g.midterm2Score, g.final2Score].forEach((val) => {
        if (val !== null && (val < 0 || val > 20)) {
          hasInvalid = true;
        }
      });
    });

    if (hasInvalid) {
      showNotification('error', 'برخی نمرات خارج از محدوده مجاز (۰ تا ۲۰) وارد شده‌اند.');
      return;
    }

    try {
      await saveGrades({
        classroomId: selectedClassroomId,
        subjectId: selectedSubjectId,
        grades: grades.map((g) => ({
          studentId: g.studentId,
          midterm1Score: g.midterm1Score,
          final1Score: g.final1Score,
          midterm2Score: g.midterm2Score,
          final2Score: g.final2Score,
        })),
      }).unwrap();

      setOverrides({});
      showNotification('success', 'دفتر نمرات مستمر و پایانی با موفقیت ذخیره شد.');
    } catch {
      showNotification('error', 'خطا در ذخیره دفتر نمرات.');
    }
  };

  const selectedClass = classrooms.find((c) => c.id === selectedClassroomId);
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);

  // Class Summary Statistics
  const validAverages = grades
    .map((g) => g.averageScore)
    .filter((a): a is number => typeof a === 'number');

  const classMean =
    validAverages.length > 0
      ? (validAverages.reduce((a, b) => a + b, 0) / validAverages.length).toFixed(2)
      : '---';

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="دفتر کلاسی الکترونیک و ثبت نمرات مستمر"
        pageSubtitle="ارزیابی مستمر و پایانی نوبت‌های اول و دوم بر مبنای مقیاس رسمی ۲۰-۰ نظام آموزشی ایران"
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

        {/* Selection & Controls Bar */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">انتخاب کلاس:</label>
                <select
                  value={selectedClassroomId}
                  onChange={(e) => handleClassroomChange(e.target.value)}
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.gradeLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">عنوان درس:</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.credits} واحد)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {hasChanges && (
                <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                  تغییرات ذخیره‌نشده دارید
                </span>
              )}

              <button
                type="button"
                onClick={handleSaveAll}
                disabled={isSaving || grades.length === 0}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'در حال ذخیره‌سازی...' : 'ذخیره کل نمرات دفتر'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <span className="text-xs font-bold text-slate-500">میانگین نمرات کلاس</span>
              <p className="text-xl font-black text-blue-700 font-mono mt-1">{classMean} از ۲۰</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Calculator className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <span className="text-xs font-bold text-slate-500">تعداد دانش‌آموزان کلاس</span>
              <p className="text-xl font-black text-slate-900 font-mono mt-1">{grades.length} نفر</p>
            </div>
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <span className="text-xs font-bold text-slate-500">واحد درسی</span>
              <p className="text-xl font-black text-emerald-700 font-mono mt-1">{selectedSubject?.credits || 3} واحد</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <Award className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Continuous Grade Ledger Matrix */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                ماتریس نمرات ارزشیابی {selectedSubject?.name} - {selectedClass?.name}
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              ورود نمره بر مبنای مقیاس ۰.۰۰ تا ۲۰.۰۰ (اعشار مجاز)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-3 w-12 text-center">ردیف</th>
                  <th className="px-4 py-3 min-w-[160px]">نام دانش‌آموز</th>
                  <th className="px-4 py-3 w-28">کد دانش‌آموزی</th>
                  <th className="px-4 py-3 text-center w-32 bg-blue-50/50">مستمر ۱ (دی‌ماه)</th>
                  <th className="px-4 py-3 text-center w-32 bg-blue-50/70">پایانی ۱ (دی‌ماه)</th>
                  <th className="px-4 py-3 text-center w-32 bg-purple-50/50">مستمر ۲ (خرداد)</th>
                  <th className="px-4 py-3 text-center w-32 bg-purple-50/70">پایانی ۲ (خرداد)</th>
                  <th className="px-4 py-3 text-center w-28 bg-emerald-50/70">میانگین نهایی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isGradebookLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400 font-medium">
                      در حال بارگذاری دفتر نمرات...
                    </td>
                  </tr>
                ) : grades.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400 font-medium">
                      دانش‌آموزی در این کلاس یافت نشد.
                    </td>
                  </tr>
                ) : (
                  grades.map((item, idx) => {
                    const isM1Invalid =
                      item.midterm1Score !== null && (item.midterm1Score < 0 || item.midterm1Score > 20);
                    const isF1Invalid =
                      item.final1Score !== null && (item.final1Score < 0 || item.final1Score > 20);
                    const isM2Invalid =
                      item.midterm2Score !== null && (item.midterm2Score < 0 || item.midterm2Score > 20);
                    const isF2Invalid =
                      item.final2Score !== null && (item.final2Score < 0 || item.final2Score > 20);

                    return (
                      <tr key={item.studentId} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{item.studentName}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{item.studentCode}</td>

                        {/* Midterm 1 */}
                        <td className="px-2 py-2 text-center bg-blue-50/30">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={item.midterm1Score ?? ''}
                            onChange={(e) =>
                              handleScoreChange(item.studentId, 'midterm1Score', e.target.value)
                            }
                            placeholder="-"
                            className={`w-20 rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold focus:outline-hidden ${
                              isM1Invalid
                                ? 'border-rose-500 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-blue-500'
                            }`}
                          />
                        </td>

                        {/* Final 1 */}
                        <td className="px-2 py-2 text-center bg-blue-50/40">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={item.final1Score ?? ''}
                            onChange={(e) =>
                              handleScoreChange(item.studentId, 'final1Score', e.target.value)
                            }
                            placeholder="-"
                            className={`w-20 rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold focus:outline-hidden ${
                              isF1Invalid
                                ? 'border-rose-500 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-blue-500'
                            }`}
                          />
                        </td>

                        {/* Midterm 2 */}
                        <td className="px-2 py-2 text-center bg-purple-50/30">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={item.midterm2Score ?? ''}
                            onChange={(e) =>
                              handleScoreChange(item.studentId, 'midterm2Score', e.target.value)
                            }
                            placeholder="-"
                            className={`w-20 rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold focus:outline-hidden ${
                              isM2Invalid
                                ? 'border-rose-500 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-purple-500'
                            }`}
                          />
                        </td>

                        {/* Final 2 */}
                        <td className="px-2 py-2 text-center bg-purple-50/40">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="20"
                            value={item.final2Score ?? ''}
                            onChange={(e) =>
                              handleScoreChange(item.studentId, 'final2Score', e.target.value)
                            }
                            placeholder="-"
                            className={`w-20 rounded-lg border px-2 py-1.5 text-center font-mono text-xs font-bold focus:outline-hidden ${
                              isF2Invalid
                                ? 'border-rose-500 bg-rose-50 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-900 focus:border-purple-500'
                            }`}
                          />
                        </td>

                        {/* Live Average */}
                        <td className="px-4 py-3 text-center bg-emerald-50/40">
                          <span
                            className={`font-mono text-sm font-black ${
                              typeof item.averageScore === 'number' && !isNaN(item.averageScore) && item.averageScore >= 12
                                ? 'text-emerald-700'
                                : typeof item.averageScore === 'number' && !isNaN(item.averageScore) && item.averageScore >= 10
                                ? 'text-amber-700'
                                : typeof item.averageScore === 'number' && !isNaN(item.averageScore)
                                ? 'text-rose-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {typeof item.averageScore === 'number' && !isNaN(item.averageScore) ? item.averageScore.toFixed(2) : '---'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
