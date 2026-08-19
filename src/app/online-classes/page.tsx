'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  Video,
  Play,
  Users,
  Calendar,
  Clock,
  Radio,
  Sparkles,
  ShieldCheck,
  BookOpen,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface LiveClassroomItem {
  id: string;
  title: string;
  subject: string;
  teacherName: string;
  gradeName: string;
  startTime: string;
  duration: string;
  status: 'LIVE' | 'SCHEDULED' | 'FINISHED';
  participantsCount: number;
  maxCapacity: number;
  coverColor: string;
}

const INITIAL_CLASSES: LiveClassroomItem[] = [
  {
    id: 'math-101-live',
    title: 'کلاس آنلاین ریاضی و آمار ۱ (مبحث معادلات درجه دو و سهمی)',
    subject: 'ریاضی ۱',
    teacherName: 'استاد علیرضا احمدی',
    gradeName: 'پایه دهم ریاضی A',
    startTime: '۱۰:۰۰ - هم اکنون',
    duration: '۹۰ دقیقه',
    status: 'LIVE',
    participantsCount: 24,
    maxCapacity: 30,
    coverColor: 'from-blue-600 to-indigo-700',
  },
  {
    id: 'physics-201-live',
    title: 'حل تمرین و کارگاه آزمایشگاه مجازی فیزیک ۲',
    subject: 'فیزیک ۲',
    teacherName: 'دکتر مریم شجاعی',
    gradeName: 'پایه یازدهم تجربی B',
    startTime: '۱۱:۳۰ امروز',
    duration: '۶۰ دقیقه',
    status: 'SCHEDULED',
    participantsCount: 0,
    maxCapacity: 30,
    coverColor: 'from-purple-600 to-pink-700',
  },
  {
    id: 'lit-101-live',
    title: 'کارگاه آرایه‌های ادبی و تاریخ ادبیات قرن هفتم',
    subject: 'فارسی ۱',
    teacherName: 'سرکار خانم زهرا حسینی',
    gradeName: 'پایه دهم تجربی و ریاضی',
    startTime: '۱۴:۰۰ امروز',
    duration: '۴۵ دقیقه',
    status: 'SCHEDULED',
    participantsCount: 0,
    maxCapacity: 40,
    coverColor: 'from-emerald-600 to-teal-700',
  },
];

export default function OnlineClassesHub() {
  const currentUser = useAppSelector(selectCurrentUser);
  const [classesList] = useState<LiveClassroomItem[]>(INITIAL_CLASSES);
  const isTeacherOrAdmin = currentUser?.role === 'TEACHER' || currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN';

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'TEACHER', 'STUDENT', 'PARENT']}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
                <h1 className="text-xl font-black text-white">سامانه کلاس‌های آنلاین تصویری (LiveKit WebRTC)</h1>
              </div>
              <p className="text-xs text-slate-400">
                پخش زنده تدریس با کیفیت HD، وایت‌برد تعاملی، اشتراک‌گذاری صفحه و ضبط خودکار جلسات
              </p>
            </div>

            {isTeacherOrAdmin && (
              <Link
                href="/classroom/live/math-101-live"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2.5 text-xs shadow-md transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>ایجاد و شروع جلسه کلاسی جدید</span>
              </Link>
            )}
          </div>

          {/* Active Live Classes List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classesList.map((c) => {
              const isLive = c.status === 'LIVE';
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    {/* Banner */}
                    <div className={`p-4 bg-gradient-to-r ${c.coverColor} text-white relative`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full">
                          {c.subject}
                        </span>
                        {isLive ? (
                          <span className="flex items-center gap-1.5 bg-rose-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-xs animate-pulse">
                            <Radio className="w-3 h-3" />
                            در حال پخش زنده
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium bg-slate-900/40 text-slate-200 px-2 py-0.5 rounded-full">
                            برنامه‌ریزی شده
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white line-clamp-2 leading-relaxed">
                        {c.title}
                      </h3>
                    </div>

                    {/* Metadata */}
                    <div className="p-4 space-y-2.5 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">دبیر / مدرس:</span>
                        <span className="font-semibold text-slate-800">{c.teacherName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">کلاس هدف:</span>
                        <span className="font-semibold text-slate-800">{c.gradeName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">زمان شروع:</span>
                        <span className="font-semibold text-slate-800">{c.startTime}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">حاضرین در کلاس:</span>
                        <span className="font-semibold text-blue-600">
                          {isLive ? `${c.participantsCount} نفر آنلاین` : 'شروع نشده'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-4 bg-slate-50 border-t border-slate-100">
                    <Link
                      href={`/classroom/live/${c.id}`}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition shadow-xs ${
                        isLive
                          ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isLive ? 'ورود مستقیم به کلاس زنده' : 'مشاهده اتاق و ورود به انتظار'}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Hardware Checklist */}
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-blue-900 font-bold text-sm mb-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>راهنمای دسترسی به کلاس‌های مجازی هوشمند</span>
            </div>
            <ul className="text-xs text-blue-800 space-y-1.5 list-disc list-inside">
              <li>برای شرکت در کلاس حتماً اجازه دسترسی به میکروفون و دوربین را در مرورگر تأیید نمایید.</li>
              <li>در صورت افت سرعت اینترنت، کیفیت تصویر به صورت خودکار با پهنای باند تطبیق داده می‌شود.</li>
              <li>دانش‌آموزان با استفاده از دکمه «اجازه صحبت» می‌توانند نوبت صوتی دریافت نمایند.</li>
            </ul>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
