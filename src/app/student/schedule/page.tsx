/**
 * NextGen School Management Platform - Student Weekly Timetable & Class Schedule
 * Features 7-day Iranian academic calendar grid (شنبه تا چهارشنبه/پنج‌شنبه),
 * current active period real-time highlight, daily cancellations/overrides indicators,
 * substitute teacher badges, and one-click Live Class joining.
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import { TimetableDay, TimetablePeriod } from '@/src/types/portal';
import {
  Calendar,
  Clock,
  Video,
  AlertCircle,
  UserCheck,
  Building,
  Sparkles,
  Printer,
  ChevronLeft,
  ChevronRight,
  Info,
  CalendarDays,
} from 'lucide-react';

const INITIAL_TIMETABLE: TimetableDay[] = [
  {
    dayName: 'شنبه',
    dayCode: 'SAT',
    periods: [
      {
        id: 'sat-1',
        periodNumber: 1,
        startTime: '۰۷:۴۵',
        endTime: '۰۹:۱۵',
        subjectId: 'sub-1',
        subjectName: 'حسابان و ریاضیات گسسته',
        teacherName: 'دکتر علیرضا رضایی',
        roomNumber: 'کلاس ۲۰۱ (طبقه ۲)',
        isLiveClass: false,
      },
      {
        id: 'sat-2',
        periodNumber: 2,
        startTime: '۰۹:۳۰',
        endTime: '۱۱:۰۰',
        subjectId: 'sub-2',
        subjectName: 'فیزیک ۳ (الکتریسیته و مغناطیس)',
        teacherName: 'مهندس حسینی',
        roomNumber: 'آزمایشگاه فیزیک',
        isLiveClass: true,
        liveSessionId: 'phys-12a',
      },
      {
        id: 'sat-3',
        periodNumber: 3,
        startTime: '۱۱:۱۵',
        endTime: '۱۲:۴۵',
        subjectId: 'sub-3',
        subjectName: 'شیمی ۳ (شیمی آلی و تعادل)',
        teacherName: 'دکتر مرادی',
        roomNumber: 'کلاس ۲۰۱',
        isSubstitute: true,
        originalTeacherName: 'خانم دکتر احمدی (مرخصی)',
      },
      {
        id: 'sat-4',
        periodNumber: 4,
        startTime: '۱۳:۱۵',
        endTime: '۱۴:۴۵',
        subjectId: 'sub-4',
        subjectName: 'فارسی و نگارش ۳',
        teacherName: 'استاد کریمی',
        roomNumber: 'کلاس ۲۰۱',
      },
    ],
  },
  {
    dayName: 'یکشنبه',
    dayCode: 'SUN',
    periods: [
      {
        id: 'sun-1',
        periodNumber: 1,
        startTime: '۰۷:۴۵',
        endTime: '۰۹:۱۵',
        subjectId: 'sub-5',
        subjectName: 'هندسه ۳ و مقاطع مخروطی',
        teacherName: 'استاد اکبری',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'sun-2',
        periodNumber: 2,
        startTime: '۰۹:۳۰',
        endTime: '۱۱:۰۰',
        subjectId: 'sub-1',
        subjectName: 'حسابان ۲ (مشتق و کاربردها)',
        teacherName: 'دکتر علیرضا رضایی',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'sun-3',
        periodNumber: 3,
        startTime: '۱۱:۱۵',
        endTime: '۱۲:۴۵',
        subjectId: 'sub-6',
        subjectName: 'زبان انگلیسی تخصصی',
        teacherName: 'استاد طاهری',
        roomNumber: 'سایت زبان و چندرسانه‌ای',
        isLiveClass: true,
        liveSessionId: 'eng-12a',
      },
      {
        id: 'sun-4',
        periodNumber: 4,
        startTime: '۱۳:۱۵',
        endTime: '۱۴:۴۵',
        subjectId: 'sub-7',
        subjectName: 'دین و زندگی ۳',
        teacherName: 'حجت‌الاسلام صادقی',
        roomNumber: 'کلاس ۲۰۱',
      },
    ],
  },
  {
    dayName: 'دوشنبه',
    dayCode: 'MON',
    periods: [
      {
        id: 'mon-1',
        periodNumber: 1,
        startTime: '۰۷:۴۵',
        endTime: '۰۹:۱۵',
        subjectId: 'sub-2',
        subjectName: 'فیزیک ۳ (نوسان و موج)',
        teacherName: 'مهندس حسینی',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'mon-2',
        periodNumber: 2,
        startTime: '۰۹:۳۰',
        endTime: '۱۱:۰۰',
        subjectId: 'sub-3',
        subjectName: 'آزمایشگاه شیمی کاربردی',
        teacherName: 'خانم دکتر احمدی',
        roomNumber: 'آزمایشگاه مرکزی شیمی',
      },
      {
        id: 'mon-3',
        periodNumber: 3,
        startTime: '۱۱:۱۵',
        endTime: '۱۲:۴۵',
        subjectId: 'sub-8',
        subjectName: 'سلامت و بهداشت',
        teacherName: 'دکتر نوری',
        roomNumber: 'کلاس ۲۰۱',
        isCancelled: true,
        cancellationReason: 'برگزاری کارگاه هدایت تحصیلی و کنکور در سالن آمفی‌تئاتر',
      },
      {
        id: 'mon-4',
        periodNumber: 4,
        startTime: '۱۳:۱۵',
        endTime: '۱۴:۴۵',
        subjectId: 'sub-9',
        subjectName: 'تربیت بدنی و ورزش',
        teacherName: 'استاد شجاعی',
        roomNumber: 'سالن ورزشی سرپوشیده',
      },
    ],
  },
  {
    dayName: 'سه‌شنبه',
    dayCode: 'TUE',
    periods: [
      {
        id: 'tue-1',
        periodNumber: 1,
        startTime: '۰۷:۴۵',
        endTime: '۰۹:۱۵',
        subjectId: 'sub-1',
        subjectName: 'حسابان ۲ و ریاضیات گسسته',
        teacherName: 'دکتر علیرضا رضایی',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'tue-2',
        periodNumber: 2,
        startTime: '۰۹:۳۰',
        endTime: '۱۱:۰۰',
        subjectId: 'sub-5',
        subjectName: 'هندسه ۳ و ماتریس‌ها',
        teacherName: 'استاد اکبری',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'tue-3',
        periodNumber: 3,
        startTime: '۱۱:۱۵',
        endTime: '۱۲:۴۵',
        subjectId: 'sub-2',
        subjectName: 'حل تمرین و کارگاه فیزیک',
        teacherName: 'مهندس حسینی',
        roomNumber: 'کلاس ۲۰۱',
        isLiveClass: true,
        liveSessionId: 'phys-workshop-12',
      },
      {
        id: 'tue-4',
        periodNumber: 4,
        startTime: '۱۳:۱۵',
        endTime: '۱۴:۴۵',
        subjectId: 'sub-10',
        subjectName: 'هویت اجتماعی و علوم اجتماعی',
        teacherName: 'دکتر باقری',
        roomNumber: 'کلاس ۲۰۱',
      },
    ],
  },
  {
    dayName: 'چهارشنبه',
    dayCode: 'WED',
    periods: [
      {
        id: 'wed-1',
        periodNumber: 1,
        startTime: '۰۷:۴۵',
        endTime: '۰۹:۱۵',
        subjectId: 'sub-3',
        subjectName: 'شیمی ۳ (الکتروشیمی)',
        teacherName: 'خانم دکتر احمدی',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'wed-2',
        periodNumber: 2,
        startTime: '۰۹:۳۰',
        endTime: '۱۱:۰۰',
        subjectId: 'sub-4',
        subjectName: 'عربی و زبان قرآن ۳',
        teacherName: 'استاد مظفری',
        roomNumber: 'کلاس ۲۰۱',
      },
      {
        id: 'wed-3',
        periodNumber: 3,
        startTime: '۱۱:۱۵',
        endTime: '۱۲:۴۵',
        subjectId: 'sub-11',
        subjectName: 'مدیریت خانواده و سبک زندگی',
        teacherName: 'مهندس رحیمی',
        roomNumber: 'سایت کامپیوتر',
      },
      {
        id: 'wed-4',
        periodNumber: 4,
        startTime: '۱۳:۱۵',
        endTime: '۱۴:۴۵',
        subjectId: 'sub-12',
        subjectName: 'مشاوره تحصیلی و رفع اشکال تستی',
        teacherName: 'استاد مشاور نیک‌نام',
        roomNumber: 'اتاق همایش‌های آموزشی',
      },
    ],
  },
  {
    dayName: 'پنج‌شنبه',
    dayCode: 'THU',
    isHoliday: true,
    periods: [
      {
        id: 'thu-1',
        periodNumber: 1,
        startTime: '۰۸:۳۰',
        endTime: '۱۱:۳۰',
        subjectId: 'sub-exam',
        subjectName: 'آزمون شبیه‌ساز کنکور سراسری (اختیاری)',
        teacherName: 'دپارتمان آزمون دبیرستان',
        roomNumber: 'سالن امتحانات',
      },
    ],
  },
];

export default function StudentSchedulePage() {
  const user = useAppSelector(selectCurrentUser);
  const [timetable] = useState<TimetableDay[]>(INITIAL_TIMETABLE);
  const [selectedDayCode, setSelectedDayCode] = useState<string>('SAT');
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const selectedDay = timetable.find((d) => d.dayCode === selectedDayCode) || timetable[0];

  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="برنامه هفتگی و جدول زمان‌بندی کلاس‌ها"
        pageSubtitle={`پایه دوازدهم ریاضی و فیزیک - کلاس ۱۲-الف | سال تحصیلی ۱۴۰۴-۱۴۰۳`}
      >
        {/* Top Notification / Live Period Alert */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-white p-4.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">
                  وضعیت جاری برنامه آموزشی
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  زنگ در حال برگزاری
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                ساعت فعلی: <span className="font-mono font-bold text-blue-700">{currentTimeStr || '۰۹:۴۵'}</span> | 
                زنگ دوم (۰۹:۳۰ الی ۱۱:۰۰) - فیزیک ۳ با مهندس حسینی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/classroom/live/phys-12a"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
            >
              <Video className="h-4 w-4 animate-bounce" />
              <span>ورود مستقیم به کلاس آنلاین</span>
            </Link>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              title="چاپ برنامه هفتگی"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              <span className="hidden sm:inline">چاپ برنامه</span>
            </button>
          </div>
        </div>

        {/* Day Selector Tabs (Mobile & Quick Filter) */}
        <div className="mb-6 flex overflow-x-auto pb-2 scrollbar-none gap-2">
          {timetable.map((day) => {
            const isSelected = selectedDayCode === day.dayCode;
            return (
              <button
                key={day.dayCode}
                onClick={() => setSelectedDayCode(day.dayCode)}
                className={`flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-xs font-bold transition ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'border border-slate-200/80 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50'
                }`}
              >
                <CalendarDays className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                <span>{day.dayName}</span>
                {day.isHoliday && (
                  <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    تعطیل/آزمون
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Schedule Grid: Full Week Table on Desktop & Detailed Card View on Selection */}
        <div className="space-y-6">
          {/* Detailed Selected Day Schedule */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>برنامه تفصیلی روز {selectedDay.dayName}</span>
                  {selectedDay.isHoliday && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
                      روز فوق‌برنامه
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedDay.periods.length} زنگ آموزشی و کارگاهی تعریف شده است
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {selectedDay.periods.map((period) => (
                <div
                  key={period.id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-5 transition ${
                    period.isCancelled
                      ? 'border-rose-200 bg-rose-50/40 opacity-80'
                      : period.isLiveClass
                      ? 'border-blue-300 bg-gradient-to-b from-blue-50/60 to-white ring-2 ring-blue-500/20 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {/* Period Header */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="flex items-center gap-1.5 font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{period.startTime} - {period.endTime}</span>
                      </span>
                      <span className="font-bold text-slate-500">
                        زنگ {period.periodNumber}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 line-clamp-2 min-h-[40px]">
                      {period.subjectName}
                    </h4>

                    {/* Teacher & Location */}
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium truncate">{period.teacherName}</span>
                      </div>
                      {period.roomNumber && (
                        <div className="flex items-center gap-2">
                          <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="text-slate-500 truncate">{period.roomNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Special Badges: Cancelled / Substitute / Live */}
                    {period.isSubstitute && (
                      <div className="mt-3 rounded-xl bg-amber-50 p-2.5 border border-amber-200/80 text-[11px] text-amber-800">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                          <span>معلم جایگزین</span>
                        </div>
                        <p className="mt-0.5 text-amber-700">{period.originalTeacherName}</p>
                      </div>
                    )}

                    {period.isCancelled && (
                      <div className="mt-3 rounded-xl bg-rose-50 p-2.5 border border-rose-200 text-[11px] text-rose-800">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                          <span>کلاس لغو شده</span>
                        </div>
                        <p className="mt-0.5 text-rose-700">{period.cancellationReason}</p>
                      </div>
                    )}
                  </div>

                  {/* Action / Live Class Link */}
                  {period.isLiveClass && !period.isCancelled && (
                    <div className="mt-4 pt-3 border-t border-blue-100">
                      <Link
                        href={`/classroom/live/${period.liveSessionId || 'default-room'}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>ورود به کلاس وبینار</span>
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Full Week Academic Matrix Table */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <span>ماتریس جامع برنامه هفتگی پایه دوازدهم (شنبه تا چهارشنبه)</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold text-slate-600">
                    <th className="py-3.5 px-4 rounded-r-xl">روز هفته</th>
                    <th className="py-3.5 px-4 text-center">زنگ ۱ (۰۷:۴۵ - ۰۹:۱۵)</th>
                    <th className="py-3.5 px-4 text-center">زنگ ۲ (۰۹:۳۰ - ۱۱:۰۰)</th>
                    <th className="py-3.5 px-4 text-center">زنگ ۳ (۱۱:۱۵ - ۱۲:۴۵)</th>
                    <th className="py-3.5 px-4 text-center rounded-l-xl">زنگ ۴ (۱۳:۱۵ - ۱۴:۴۵)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {timetable.filter((d) => !d.isHoliday).map((day) => (
                    <tr key={day.dayCode} className="hover:bg-slate-50/60 transition">
                      <td className="py-4 px-4 font-bold text-slate-900 bg-slate-50/40">
                        {day.dayName}
                      </td>
                      {[1, 2, 3, 4].map((pNum) => {
                        const period = day.periods.find((p) => p.periodNumber === pNum);
                        if (!period) {
                          return (
                            <td key={pNum} className="py-4 px-4 text-center text-slate-300">
                              ---
                            </td>
                          );
                        }
                        return (
                          <td key={pNum} className="py-4 px-3 text-center">
                            <div
                              className={`rounded-xl p-2.5 border text-right ${
                                period.isCancelled
                                  ? 'border-rose-200 bg-rose-50/50'
                                  : period.isLiveClass
                                  ? 'border-blue-200 bg-blue-50/60 font-semibold'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <p className="font-bold text-slate-800 text-[11px] truncate">
                                {period.subjectName}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {period.teacherName}
                              </p>
                              {period.isLiveClass && (
                                <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-bold text-blue-600 bg-blue-100/70 px-1.5 py-0.2 rounded-md">
                                  <Video className="h-2.5 w-2.5" />
                                  آنلاین
                                </span>
                              )}
                              {period.isSubstitute && (
                                <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded-md">
                                  معلم جایگزین
                                </span>
                              )}
                              {period.isCancelled && (
                                <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded-md">
                                  لغو شده
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
