/**
 * NextGen School Management Platform - Teacher Attendance Workbench
 * Daily and period-based attendance register with fast batch actions,
 * tardiness minute tracking, excuse reason logs, and optimistic batch mutations.
 */

'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useGetAttendanceSheetQuery,
  useSaveBatchAttendanceMutation,
} from '@/src/store/api/schoolApi';
import { AttendanceStatus } from '@/src/types/academic';
import {
  CheckSquare,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Save,
  Check,
  Calendar,
  Sparkles,
  Edit3,
  X,
} from 'lucide-react';

interface LocalStudentRecord {
  studentId: string;
  studentName: string;
  studentCode: string;
  nationalCode: string;
  status: AttendanceStatus;
  tardyMinutes: number;
  excuseNote: string;
}

export default function TeacherAttendancePage() {
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('cls-1');
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>('۱۴۰۳/۰۸/۲۶');
  const [overrides, setOverrides] = useState<Record<string, { status?: AttendanceStatus; tardyMinutes?: number; excuseNote?: string }>>({});
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Excuse Note Modal state
  const [activeNoteStudent, setActiveNoteStudent] = useState<LocalStudentRecord | null>(null);
  const [tempNoteText, setTempNoteText] = useState('');

  // Queries
  const { data: classrooms = [] } = useGetClassroomsQuery();
  const { data: sheetData, isLoading: isSheetLoading } = useGetAttendanceSheetQuery({
    classroomId: selectedClassroomId,
    date: selectedDate,
    periodNumber: selectedPeriod,
  });

  // Mutations
  const [saveAttendance, { isLoading: isSaving }] = useSaveBatchAttendanceMutation();

  // Reset overrides when changing classroom or period
  const handleClassroomChange = (clsId: string) => {
    setSelectedClassroomId(clsId);
    setOverrides({});
  };

  const handlePeriodChange = (period: number) => {
    setSelectedPeriod(period);
    setOverrides({});
  };

  // Derive consolidated records
  const records: LocalStudentRecord[] = React.useMemo(() => {
    if (!sheetData?.records) return [];
    return sheetData.records.map((r) => {
      const ov = overrides[r.studentId];
      return {
        studentId: r.studentId,
        studentName: r.studentName,
        studentCode: r.studentCode,
        nationalCode: r.nationalCode,
        status: ov?.status !== undefined ? ov.status : r.status,
        tardyMinutes: ov?.tardyMinutes !== undefined ? ov.tardyMinutes : (r.tardyMinutes || 0),
        excuseNote: ov?.excuseNote !== undefined ? ov.excuseNote : (r.excuseNote || ''),
      };
    });
  }, [sheetData, overrides]);

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Status Change Handler
  const handleStatusChange = (studentId: string, newStatus: AttendanceStatus) => {
    setOverrides((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status: newStatus,
        tardyMinutes: newStatus === 'TARDY' ? (prev[studentId]?.tardyMinutes || 15) : 0,
      },
    }));
  };

  // Tardy Minutes Change Handler
  const handleTardyMinutesChange = (studentId: string, minutes: number) => {
    setOverrides((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        tardyMinutes: minutes,
      },
    }));
  };

  // Bulk Action: Mark All Present
  const handleMarkAllPresent = () => {
    if (!sheetData?.records) return;
    const newOverrides: Record<string, { status: AttendanceStatus; tardyMinutes: number }> = {};
    sheetData.records.forEach((r) => {
      newOverrides[r.studentId] = { status: 'PRESENT', tardyMinutes: 0 };
    });
    setOverrides(newOverrides);
    showNotification('success', 'تمام دانش‌آموزان به عنوان «حاضر» علامت‌گذاری شدند.');
  };

  // Save Batch to Backend
  const handleSaveAttendance = async () => {
    try {
      await saveAttendance({
        classroomId: selectedClassroomId,
        date: selectedDate,
        periodNumber: selectedPeriod,
        records: records.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          tardyMinutes: r.tardyMinutes,
          excuseNote: r.excuseNote,
        })),
      }).unwrap();

      setOverrides({});
      showNotification('success', 'اطلاعات حضور و غیاب این زنگ با موفقیت ذخیره و ثبت شد.');
    } catch {
      showNotification('error', 'خطا در ثبت دفتر حضور و غیاب.');
    }
  };

  // Save Note Modal
  const handleSaveNote = () => {
    if (activeNoteStudent) {
      setOverrides((prev) => ({
        ...prev,
        [activeNoteStudent.studentId]: {
          ...prev[activeNoteStudent.studentId],
          excuseNote: tempNoteText,
        },
      }));
      setActiveNoteStudent(null);
      setTempNoteText('');
    }
  };

  // Summary Metrics
  const presentCount = records.filter((r) => r.status === 'PRESENT').length;
  const excusedCount = records.filter((r) => r.status === 'EXCUSED_ABSENCE').length;
  const unexcusedCount = records.filter((r) => r.status === 'UNEXCUSED_ABSENCE').length;
  const tardyCount = records.filter((r) => r.status === 'TARDY').length;

  const selectedClass = classrooms.find((c) => c.id === selectedClassroomId);

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="دفتر ثبت حضور و غیاب الکترونیک کلاسی"
        pageSubtitle="ثبت لحظه‌ای وضعیت حضور، اعلام خودکار به اولیا، پیگیری تأخیر در ورود و علل غیبت دانش‌آموزان"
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

        {/* Filter & Control Bar */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Class Picker */}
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

              {/* Period Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700">زنگ آموزشی:</label>
                <select
                  value={selectedPeriod}
                  onChange={(e) => handlePeriodChange(Number(e.target.value))}
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                >
                  <option value={1}>زنگ اول (۰۷:۴۵ الی ۰۹:۱۵)</option>
                  <option value={2}>زنگ دوم (۰۹:۳۰ الی ۱۱:۰۰)</option>
                  <option value={3}>زنگ سوم (۱۱:۱۵ الی ۱۲:۴۵)</option>
                  <option value={4}>زنگ چهارم (۱۳:۱۵ الی ۱۴:۳۰)</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700">تاریخ جلسه:</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold text-slate-800">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span>{selectedDate}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-xs"
              >
                <Check className="h-4 w-4" />
                <span>حاضر کردن همه</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={isSaving || records.length === 0}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'در حال ثبت...' : 'ذخیره و ثبت نهایی دفتر'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Real-time Metric Pill Counters */}
        <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div>
              <span className="text-xs font-bold text-emerald-800">حاضرین</span>
              <p className="text-xl font-black text-emerald-900 mt-1">{presentCount} نفر</p>
            </div>
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div>
              <span className="text-xs font-bold text-amber-800">غایب موجه</span>
              <p className="text-xl font-black text-amber-900 mt-1">{excusedCount} نفر</p>
            </div>
            <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
            <div>
              <span className="text-xs font-bold text-rose-800">غایب غیرموجه</span>
              <p className="text-xl font-black text-rose-900 mt-1">{unexcusedCount} نفر</p>
            </div>
            <div className="rounded-xl bg-rose-100 p-2 text-rose-700">
              <XCircle className="h-5 w-5" />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
            <div>
              <span className="text-xs font-bold text-sky-800">تأخیر در ورود</span>
              <p className="text-xl font-black text-sky-900 mt-1">{tardyCount} نفر</p>
            </div>
            <div className="rounded-xl bg-sky-100 p-2 text-sky-700">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Student Attendance Roster Sheet */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              فهرست اسامی دانش‌آموزان - {selectedClass?.name || 'کلاس'}
            </h3>
            <span className="text-xs text-slate-500 font-medium">مجموع: {records.length} نفر</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <tr>
                  <th className="px-4 py-3 w-12 text-center">ردیف</th>
                  <th className="px-4 py-3">نام و نام خانوادگی</th>
                  <th className="px-4 py-3">کد دانش‌آموزی</th>
                  <th className="px-4 py-3 text-center">وضعیت حضور در جلسه</th>
                  <th className="px-4 py-3">دقایق تأخیر</th>
                  <th className="px-4 py-3">یادداشت و علت غیبت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isSheetLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-medium">
                      در حال بارگذاری لیست حضور و غیاب...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-medium">
                      دانش‌آموزی در این کلاس یافت نشد.
                    </td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr key={rec.studentId} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{rec.studentName}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{rec.studentCode}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Present Button */}
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rec.studentId, 'PRESENT')}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              rec.status === 'PRESENT'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            حاضر
                          </button>

                          {/* Excused Button */}
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rec.studentId, 'EXCUSED_ABSENCE')}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              rec.status === 'EXCUSED_ABSENCE'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            غایب موجه
                          </button>

                          {/* Unexcused Button */}
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rec.studentId, 'UNEXCUSED_ABSENCE')}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              rec.status === 'UNEXCUSED_ABSENCE'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            غایب غیرموجه
                          </button>

                          {/* Tardy Button */}
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rec.studentId, 'TARDY')}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                              rec.status === 'TARDY'
                                ? 'bg-sky-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            تأخیر
                          </button>
                        </div>
                      </td>

                      {/* Tardy Minutes Selector */}
                      <td className="px-4 py-3">
                        {rec.status === 'TARDY' ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max="90"
                              value={rec.tardyMinutes}
                              onChange={(e) =>
                                handleTardyMinutesChange(rec.studentId, Number(e.target.value))
                              }
                              className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-mono text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-hidden"
                            />
                            <span className="text-[11px] text-slate-500 font-semibold">دقیقه</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">---</span>
                        )}
                      </td>

                      {/* Excuse Note */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveNoteStudent(rec);
                              setTempNoteText(rec.excuseNote || '');
                            }}
                            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                              rec.excuseNote
                                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>{rec.excuseNote ? 'مشاهده یادداشت' : 'افزودن توضیحات'}</span>
                          </button>
                          {rec.excuseNote && (
                            <span className="truncate max-w-[150px] text-slate-500 text-[11px]">
                              {rec.excuseNote}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Excuse Note Modal */}
        {activeNoteStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <Edit3 className="h-5 w-5" />
                  <h3 className="text-sm font-bold text-slate-900">
                    ثبت علت غیبت / یادداشت برای {activeNoteStudent.studentName}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveNoteStudent(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700">علت موجه‌بودن یا توضیحات تماس با اولیا:</label>
                <textarea
                  rows={3}
                  value={tempNoteText}
                  onChange={(e) => setTempNoteText(e.target.value)}
                  placeholder="مثال: ارائه گواهی پزشکی یا تماس تلفنی ولی جهت اطلاع از کسالت..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  ذخیره یادداشت
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNoteStudent(null)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
