/**
 * NextGen School Management Platform - Admin Report Card (Karnameh) Console
 * Batch generation, official Iranian 0-20 weighted calculation, class ranking,
 * tamper-proof lock/publish controls, and official printable sheet preview.
 */

'use client';

import React, { useState } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useGetReportCardsQuery,
  useGenerateReportCardsMutation,
  useToggleReportCardLockMutation,
} from '@/src/store/api/schoolApi';
import { StudentReportCard } from '@/src/types/academic';
import {
  FileSpreadsheet,
  Printer,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  School,
  GraduationCap,
  Award,
  Eye,
  X,
} from 'lucide-react';

export default function AdminReportCardsPage() {
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('cls-1');
  const [selectedTerm, setSelectedTerm] = useState<string>('TERM_1');
  const [selectedReportCard, setSelectedReportCard] = useState<StudentReportCard | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries
  const { data: classrooms = [] } = useGetClassroomsQuery();
  const { data: reportCards = [], isLoading: isReportCardsLoading, refetch } = useGetReportCardsQuery({
    classroomId: selectedClassroomId,
    term: selectedTerm,
  });

  // Mutations
  const [generateReportCards, { isLoading: isGenerating }] = useGenerateReportCardsMutation();
  const [toggleLock, { isLoading: isLocking }] = useToggleReportCardLockMutation();

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleGenerateBatch = async () => {
    try {
      const res = await generateReportCards({
        classroomId: selectedClassroomId,
        term: selectedTerm,
      }).unwrap();
      showNotification('success', res.message || 'صدور و محاسبه کارنامه‌ها با موفقیت انجام شد.');
      refetch();
    } catch {
      showNotification('error', 'خطا در محاسبه و صدور کارنامه‌ها.');
    }
  };

  const handleToggleLock = async (rc: StudentReportCard) => {
    try {
      await toggleLock({ id: rc.id, isLocked: !rc.isLocked }).unwrap();
      showNotification(
        'success',
        rc.isLocked ? 'کارنامه از حالت قفل خارج شد و قابل ویرایش است.' : 'کارنامه قفل و رسماً نهایی شد.'
      );
    } catch {
      showNotification('error', 'خطا در تغییر وضعیت قفل کارنامه.');
    }
  };

  const selectedClass = classrooms.find((c) => c.id === selectedClassroomId);

  // Filter report cards for selected classroom
  const filteredCards = reportCards.filter(
    (rc) => rc.classroomId === selectedClassroomId && rc.term === selectedTerm
  );

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL']}>
      <DashboardLayout
        pageTitle="میز صدور و بررسی کارنامه‌های تحصیلی (نظام ۲۰ نمره‌ای)"
        pageSubtitle="محاسبه میانگین وزنی دروس، رتبه‌بندی کلاسی، ثبت نمره انضباط و قفل نهایی جهت مشاهده اولیا و دانش‌آموزان"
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

        {/* Control Bar: Class, Term, and Action */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">انتخاب کلاس:</label>
                <select
                  value={selectedClassroomId}
                  onChange={(e) => setSelectedClassroomId(e.target.value)}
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
                <label className="block text-xs font-bold text-slate-700">دوره / نوبت امتحانی:</label>
                <select
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                >
                  <option value="TERM_1">نوبت اول (دی‌ماه)</option>
                  <option value="TERM_2">نوبت دوم (خردادماه)</option>
                  <option value="ANNUAL">کارنامه نهایی سالانه</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleGenerateBatch}
                disabled={isGenerating}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
              >
                <RotateCcw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>{isGenerating ? 'در حال محاسبه نمرات...' : 'محاسبه و صدور گروهی کارنامه‌ها'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Report Cards Table */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                فهرست کارنامه‌های صادره - {selectedClass?.name || 'کلاس'}
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              تعداد دانش‌آموزان: {filteredCards.length} نفر
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-3">رتبه</th>
                  <th className="px-4 py-3">نام و نام خانوادگی</th>
                  <th className="px-4 py-3">کد دانش‌آموزی</th>
                  <th className="px-4 py-3">معدل کل وزنی (از ۲۰)</th>
                  <th className="px-4 py-3">نمره انضباط</th>
                  <th className="px-4 py-3">وضعیت نتیجه</th>
                  <th className="px-4 py-3">وضعیت قفل رسمی</th>
                  <th className="px-4 py-3 text-center">مشاهده و چاپ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isReportCardsLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400 font-medium">
                      در حال دریافت کارنامه‌ها...
                    </td>
                  </tr>
                ) : filteredCards.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center">
                      <FileSpreadsheet className="mx-auto h-12 w-12 text-slate-300" />
                      <p className="mt-3 text-sm font-bold text-slate-700">
                        هنوز برای این دوره کارنامه‌ای صادر نشده است.
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        جهت تولید کارنامه‌های کلاسی بر روی دکمه «محاسبه و صدور گروهی کارنامه‌ها» کلیک فرمایید.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredCards.map((rc) => (
                    <tr key={rc.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            rc.rankInClass === 1
                              ? 'bg-amber-100 text-amber-800'
                              : rc.rankInClass === 2
                              ? 'bg-slate-200 text-slate-800'
                              : rc.rankInClass === 3
                              ? 'bg-amber-50 text-amber-700'
                              : 'text-slate-500 font-mono'
                          }`}
                        >
                          {rc.rankInClass}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{rc.studentName}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{rc.studentCode}</td>
                      <td className="px-4 py-3 font-bold text-blue-700 text-sm">
                        {typeof rc.weightedGPA === 'number' && !isNaN(rc.weightedGPA)
                          ? rc.weightedGPA.toFixed(2)
                          : '---'}
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-700">
                        {typeof rc.disciplineGrade === 'number' && !isNaN(rc.disciplineGrade)
                          ? rc.disciplineGrade.toFixed(1)
                          : '---'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            rc.status === 'PASSED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : rc.status === 'CONDITIONAL'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {rc.status === 'PASSED'
                            ? 'قبول ممتاز'
                            : rc.status === 'CONDITIONAL'
                            ? 'مشروط'
                            : 'تجدید'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleLock(rc)}
                          disabled={isLocking}
                          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            rc.isLocked
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {rc.isLocked ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              <span>قفل نهایی</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5 text-slate-400" />
                              <span>باز و قابل ویرایش</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => {
                            setSelectedReportCard(rc);
                            setShowPrintModal(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>مشاهده و چاپ</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* OFFICIAL PRINTABLE KARNAMEH MODAL */}
        {/* ------------------------------------------------------------------ */}
        {showPrintModal && selectedReportCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="w-full max-w-3xl rounded-3xl bg-white p-8 shadow-2xl animate-in zoom-in-95 duration-150 my-auto">
              {/* Modal Actions */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6 print:hidden">
                <div className="flex items-center gap-2 text-slate-800">
                  <GraduationCap className="h-6 w-6 text-blue-600" />
                  <h2 className="text-base font-bold">برگ رسمی کارنامه تحصیلی</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
                  >
                    <Printer className="h-4 w-4" />
                    <span>چاپ رسمی (Print / PDF)</span>
                  </button>
                  <button
                    onClick={() => setShowPrintModal(false)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 transition"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Official Persian Report Card Sheet */}
              <div className="border-2 border-slate-900 p-6 rounded-2xl bg-white text-slate-900 font-sans">
                {/* Official Header */}
                <div className="text-center border-b-2 border-slate-900 pb-4">
                  <p className="text-xs font-bold tracking-widest text-slate-600">جمهوری اسلامی ایران</p>
                  <p className="text-xs font-bold text-slate-700">وزارت آموزش و پرورش - اداره کل آموزش و پرورش</p>
                  <h1 className="text-lg font-black text-slate-900 mt-1">
                    کارنامه ارزشیابی تحصیلی و تربیتی دوره دوم متوسطه
                  </h1>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    سال تحصیلی: {selectedReportCard.academicYear} | نوبت:{' '}
                    {selectedReportCard.term === 'TERM_1'
                      ? 'نوبت اول (دی‌ماه)'
                      : selectedReportCard.term === 'TERM_2'
                      ? 'نوبت دوم (خردادماه)'
                      : 'پایان دوره سالانه'}
                  </p>
                </div>

                {/* Student Info Matrix */}
                <div className="grid grid-cols-3 gap-3 py-3 border-b border-slate-300 text-xs">
                  <div>
                    <span className="text-slate-500">نام و نام خانوادگی:</span>{' '}
                    <strong className="text-slate-900">{selectedReportCard.studentName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">شماره ملی:</span>{' '}
                    <strong className="font-mono text-slate-900">{selectedReportCard.nationalCode}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">شماره دانش‌آموزی:</span>{' '}
                    <strong className="font-mono text-slate-900">{selectedReportCard.studentCode}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">کلاس آموزشی:</span>{' '}
                    <strong className="text-slate-900">{selectedReportCard.classroomName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">رشته تحصیلی:</span>{' '}
                    <strong className="text-slate-900">ریاضی و فیزیک</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">تاریخ صدور:</span>{' '}
                    <strong className="font-mono text-slate-900">{selectedReportCard.issuedAt}</strong>
                  </div>
                </div>

                {/* Grade Table */}
                <div className="mt-4">
                  <table className="w-full text-right text-xs border border-slate-900">
                    <thead className="bg-slate-100 border-b border-slate-900 text-slate-900 font-bold">
                      <tr>
                        <th className="p-2 border-l border-slate-900 text-center w-12">ردیف</th>
                        <th className="p-2 border-l border-slate-900">نام عنوان درس</th>
                        <th className="p-2 border-l border-slate-900 text-center w-20">تعداد واحد</th>
                        <th className="p-2 border-l border-slate-900 text-center w-28">نمره نهایی (۰-۲۰)</th>
                        <th className="p-2 text-center w-28">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {selectedReportCard.subjectGrades.map((sg, idx) => (
                        <tr key={sg.subjectId}>
                          <td className="p-2 border-l border-slate-300 text-center font-mono">{idx + 1}</td>
                          <td className="p-2 border-l border-slate-300 font-bold">{sg.subjectName}</td>
                          <td className="p-2 border-l border-slate-300 text-center font-bold">{sg.credits}</td>
                          <td className="p-2 border-l border-slate-300 text-center font-black text-sm text-blue-900">
                            {typeof sg.score === 'number' && !isNaN(sg.score) ? sg.score.toFixed(2) : '---'}
                          </td>
                          <td className="p-2 text-center font-semibold text-emerald-700">
                            {typeof sg.score === 'number' && !isNaN(sg.score)
                              ? sg.score >= 10
                                ? 'قبول'
                                : 'نیاز به تلاش'
                              : '---'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Evaluation Summary Footer */}
                <div className="mt-4 grid grid-cols-4 gap-3 bg-slate-50 p-4 border border-slate-900 rounded-xl text-xs text-center">
                  <div>
                    <span className="text-slate-500 block">معدل کل کل وزنی</span>
                    <strong className="text-base font-black text-blue-900">
                      {typeof selectedReportCard.weightedGPA === 'number' && !isNaN(selectedReportCard.weightedGPA)
                        ? selectedReportCard.weightedGPA.toFixed(2)
                        : '---'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">نمره انضباط</span>
                    <strong className="text-base font-black text-emerald-700">
                      {typeof selectedReportCard.disciplineGrade === 'number' && !isNaN(selectedReportCard.disciplineGrade)
                        ? selectedReportCard.disciplineGrade.toFixed(2)
                        : '---'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">رتبه در کلاس</span>
                    <strong className="text-base font-black text-slate-900">
                      {selectedReportCard.rankInClass} از {selectedReportCard.totalStudentsInClass}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">نتیجه نهایی</span>
                    <strong className="text-base font-black text-emerald-800">قبول پایه</strong>
                  </div>
                </div>

                {/* Signatures */}
                <div className="mt-8 grid grid-cols-3 gap-4 text-center text-xs pt-4 border-t border-dashed border-slate-400">
                  <div>
                    <p className="text-slate-500">امضای ولی دانش‌آموز:</p>
                    <div className="h-12"></div>
                  </div>
                  <div>
                    <p className="text-slate-500">امضای مشاور و دبیر راهنما:</p>
                    <div className="h-12"></div>
                  </div>
                  <div>
                    <p className="text-slate-500">مهر و امضای مدیریت مدرسه:</p>
                    <div className="h-12"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
