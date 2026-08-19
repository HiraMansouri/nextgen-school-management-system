/**
 * NextGen School Management Platform - Admin Management Dashboard
 */

'use client';

import React from 'react';
import Link from 'next/link';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  Users,
  BookOpen,
  Calendar,
  Video,
  TrendingUp,
  CheckCircle,
  Clock,
  Shield,
  ShieldCheck,
  Activity,
  ArrowLeft,
  UserPlus,
  FileSpreadsheet,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const user = useAppSelector(selectCurrentUser);

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL']}>
      <DashboardLayout
        pageTitle="داشبورد مدیریت و نظارت کل مدرسه"
        pageSubtitle={`خوش‌آمدید ${user?.fullName || 'مدیر / معاون گرامی'} | پایش هم‌زمان فعالیت‌های آموزشی، انضباطی و اعضای مدرسه`}
      >
        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">کل دانش‌آموزان فعال</span>
              <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۶۵۰ نفر</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600 font-semibold">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>۹۸.۴٪ ثبت‌نام قطعی سال تحصیلی جاری</span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">کلاس‌های آنلاین زنده</span>
              <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-600">
                <Video className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۴ کلاس در حال پخش</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-blue-600 font-semibold">
              <Activity className="h-3.5 w-3.5" />
              <span>۱۱۸ کاربر متصل در بستر LiveKit WebRTC</span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">درصد حضور امروز مدرسه</span>
              <div className="rounded-2xl bg-purple-50 p-2.5 text-purple-600">
                <CheckCircle className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۹۶.۲٪</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-slate-500 font-medium">
              <Clock className="h-3.5 w-3.5" />
              <span>ثبت شده در دفتر حضور و غیاب الکترونیک</span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">دبیران و کادر آموزشی</span>
              <div className="rounded-2xl bg-amber-50 p-2.5 text-amber-600">
                <Shield className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۳۲ دبیر + ۳ معاون</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600 font-semibold">
              <span>۱ مدیر مدرسه + ۳ معاون فعال</span>
            </div>
          </div>
        </div>

        {/* Primary Management Workbench Cards */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: User Management CRUD */}
          <Link
            href="/admin/users"
            className="group rounded-3xl border-2 border-blue-200 bg-gradient-to-br from-blue-50/70 via-white to-white p-6 shadow-xs hover:border-blue-500 hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20 group-hover:scale-105 transition">
                <Users className="h-6 w-6" />
              </div>
              <span className="rounded-xl bg-blue-100 px-3 py-1 text-[11px] font-bold text-blue-800">
                مدیریت کاربران
              </span>
            </div>
            <h3 className="mt-4 text-base font-black text-slate-900 group-hover:text-blue-600 transition">
              تعریف مدیر، معاونین، اساتید و اولیا
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              ثبت مدیر جدید (قانون تک‌مدیر)، معاونان آموزشی و انضباطی، ثبت دبیران و پیوند والدین به پرونده فرزندان.
            </p>
            <div className="mt-4 flex items-center gap-1 text-xs font-bold text-blue-600">
              <span>ورود به میز کار کاربران</span>
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 2: Academic Structure CRUD */}
          <Link
            href="/admin/academics"
            className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-xs hover:border-emerald-500 hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20 group-hover:scale-105 transition">
                <BookOpen className="h-6 w-6" />
              </div>
              <span className="rounded-xl bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                ساختار آموزشی
              </span>
            </div>
            <h3 className="mt-4 text-base font-black text-slate-900 group-hover:text-emerald-600 transition">
              کلاس‌ها، دوره‌ها و تخصیص اساتید
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              ایجاد کلاس‌های درسی، تعیین ظرفیت، پایه‌ها و رشته‌های تحصیلی و انتساب دبیران به عناوین درسی.
            </p>
            <div className="mt-4 flex items-center gap-1 text-xs font-bold text-emerald-600">
              <span>مدیریت کلاس‌ها و دروس</span>
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 3: Report Cards & Official Evaluation */}
          <Link
            href="/admin/report-cards"
            className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-xs hover:border-purple-500 hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-md shadow-purple-600/20 group-hover:scale-105 transition">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <span className="rounded-xl bg-purple-100 px-3 py-1 text-[11px] font-bold text-purple-800">
                کارنامه رسمی
              </span>
            </div>
            <h3 className="mt-4 text-base font-black text-slate-900 group-hover:text-purple-600 transition">
              صدور کارنامه و تأیید نمرات نهایی
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              محاسبه معدل وزنی کل، رتبه‌بندی کلاسی، ثبت نمره انضباط و صدور گزارش نهایی نوبت اول و دوم.
            </p>
            <div className="mt-4 flex items-center gap-1 text-xs font-bold text-purple-600">
              <span>صدور و چاپ کارنامه‌ها</span>
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition" />
            </div>
          </Link>
        </div>

        {/* Quick System Operations Details */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">سیاست‌های راهبری و سطوح دسترسی</h3>
            <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
              قوانین سامانه
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <h4 className="text-sm font-bold text-blue-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span>قانون تک‌مدیر (Single Principal)</span>
              </h4>
              <p className="mt-1 text-xs text-blue-800 leading-relaxed">
                سامانه در هر لحظه یک مدیر فعال را به عنوان عالی‌ترین مقام اجرایی واحد آموزشی می‌شناسد.
              </p>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <h4 className="text-sm font-bold text-indigo-900 flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600" />
                <span>معاونان مدرسه (Full Operational Parity)</span>
              </h4>
              <p className="mt-1 text-xs text-indigo-800 leading-relaxed">
                معاونان آموزشی، انضباطی و اجرایی به تمامی عملیات تعریف کلاس، ثبت کاربر و نظارت دسترسی دارند.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
              <h4 className="text-sm font-bold text-amber-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-600" />
                <span>پیوند اولیا (Parent-Child Linking)</span>
              </h4>
              <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                هر حساب کاربری ولی مستقیماً به شناسنامه و پرونده تحصیلی یک یا چند فرزند متصل می‌گردد.
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
