'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Video,
  CheckSquare,
  Sparkles,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface TimetableSlot {
  day: string;
  period: string;
  time: string;
  subject: string;
  classroom: string;
  room: string;
  studentCount: number;
  isLiveAvailable?: boolean;
}

const WEEK_DAYS = ['شنبه', 'یک‌شنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه'];
const PERIOD_TIMES = [
  { name: 'زنگ اول', time: '۰۸:۰۰ - ۰۹:۳۰' },
  { name: 'زنگ دوم', time: '۰۹:۴۵ - ۱۱:۱۵' },
  { name: 'زنگ سوم', time: '۱۱:۳۰ - ۱۳:۰۰' },
  { name: 'زنگ چهارم', time: '۱۳:۳۰ - ۱۵:۰۰' },
];

const TEACHER_SLOTS: Record<string, Record<string, TimetableSlot>> = {
  'شنبه': {
    'زنگ اول': {
      day: 'شنبه',
      period: 'زنگ اول',
      time: '۰۸:۰۰ - ۰۹:۳۰',
      subject: 'ریاضی و آمار ۱',
      classroom: 'کلاس ۱۰۱ - پایه دهم ریاضی A',
      room: 'اتاق ۱۰۱ (طبقه اول)',
      studentCount: 28,
      isLiveAvailable: true,
    },
    'زنگ دوم': {
      day: 'شنبه',
      period: 'زنگ دوم',
      time: '۰۹:۴۵ - ۱۱:۱۵',
      subject: 'حسابان ۱',
      classroom: 'کلاس ۲۰۱ - پایه یازدهم ریاضی',
      room: 'اتاق ۲۰۱ (طبقه دوم)',
      studentCount: 26,
    },
  },
  'یک‌شنبه': {
    'زنگ دوم': {
      day: 'یک‌شنبه',
      period: 'زنگ دوم',
      time: '۰۹:۴۵ - ۱۱:۱۵',
      subject: 'ریاضی ۲ (تجربی)',
      classroom: 'کلاس ۲۰۲ - پایه یازدهم تجربی B',
      room: 'اتاق ۲۰۲ (طبقه دوم)',
      studentCount: 30,
      isLiveAvailable: true,
    },
    'زنگ سوم': {
      day: 'یک‌شنبه',
      period: 'زنگ سوم',
      time: '۱۱:۳۰ - ۱۳:۰۰',
      subject: 'هندسه ۱',
      classroom: 'کلاس ۱۰۱ - پایه دهم ریاضی A',
      room: 'اتاق ۱۰۱',
      studentCount: 28,
    },
  },
  'دوشنبه': {
    'زنگ اول': {
      day: 'دوشنبه',
      period: 'زنگ اول',
      time: '۰۸:۰۰ - ۰۹:۳۰',
      subject: 'ریاضی و آمار ۱',
      classroom: 'کلاس ۱۰۱ - پایه دهم ریاضی A',
      room: 'اتاق ۱۰۱',
      studentCount: 28,
    },
    'زنگ چهارم': {
      day: 'دوشنبه',
      period: 'زنگ چهارم',
      time: '۱۳:۳۰ - ۱۵:۰۰',
      subject: 'کارگاه حل تمرین المپیاد ریاضی',
      classroom: 'کلاس المپیاد و نخبگان',
      room: 'سالن کنفرانس شهید مطهری',
      studentCount: 15,
      isLiveAvailable: true,
    },
  },
  'سه‌شنبه': {
    'زنگ دوم': {
      day: 'سه‌شنبه',
      period: 'زنگ دوم',
      time: '۰۹:۴۵ - ۱۱:۱۵',
      subject: 'حسابان ۱',
      classroom: 'کلاس ۲۰۱ - پایه یازدهم ریاضی',
      room: 'اتاق ۲۰۱',
      studentCount: 26,
    },
  },
  'چهارشنبه': {
    'زنگ اول': {
      day: 'چهارشنبه',
      period: 'زنگ اول',
      time: '۰۸:۰۰ - ۰۹:۳۰',
      subject: 'ریاضی و آمار ۱ (رفع اشکال)',
      classroom: 'کلاس ۱۰۱ - پایه دهم ریاضی A',
      room: 'اتاق ۱۰۱',
      studentCount: 28,
      isLiveAvailable: true,
    },
  },
};

export default function TeacherSchedulePage() {
  const [selectedDay, setSelectedDay] = useState('شنبه');

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <h1 className="text-xl font-black text-slate-900">برنامه هفتگی تدریس و زمان‌بندی جلسات</h1>
              </div>
              <p className="text-xs text-slate-500">
                تقویم آموزشی هفتگی دبیر • سال تحصیلی ۱۴۰۴-۱۴۰۵ • مجموع ساعات تدریس موظف: ۲۴ ساعت در هفته
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/teacher/attendance"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                <CheckSquare className="w-4 h-4" />
                <span>ثبت حضور و غیاب کلاسی</span>
              </Link>
            </div>
          </div>

          {/* Day Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
            {WEEK_DAYS.map((day) => {
              const count = Object.keys(TEACHER_SLOTS[day] || {}).length;
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  <span>{day}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count} زنگ
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Timetable Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PERIOD_TIMES.map((period) => {
              const slot = TEACHER_SLOTS[selectedDay]?.[period.name];

              if (!slot) {
                return (
                  <div
                    key={period.name}
                    className="p-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[140px]"
                  >
                    <span className="text-xs font-bold text-slate-400">{period.name}</span>
                    <span className="text-[11px] text-slate-400 font-mono">{period.time}</span>
                    <span className="text-xs text-slate-400">بدون کلاس تدریس (ساعت خالی)</span>
                  </div>
                );
              }

              return (
                <div
                  key={period.name}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 transition space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md">
                        {period.name} • {period.time}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-2">{slot.subject}</h3>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">{slot.classroom}</p>
                    </div>

                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <BookOpen className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{slot.room}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>{slot.studentCount} دانش‌آموز</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href="/teacher/attendance"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-slate-500" />
                      <span>ثبت حضور غیاب</span>
                    </Link>

                    {slot.isLiveAvailable && (
                      <Link
                        href="/online-classes"
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-xs"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>شروع کلاس زنده</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
