/**
 * NextGen School Management Platform - Student Dashboard
 */

'use client';

import React from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  BookOpen,
  Calendar,
  Video,
  FileSpreadsheet,
  CheckCircle,
  MessageSquare,
  Award,
} from 'lucide-react';

export default function StudentDashboardPage() {
  const user = useAppSelector(selectCurrentUser);

  return (
    <RoleGuard allowedRoles={['STUDENT', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز کار دانش‌آموز"
        pageSubtitle={`دانش‌آموز عزیز ${user?.fullName || ''} | پایه دوازدهم ریاضی و فیزیک`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">معدل کل نیمسال</span>
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-emerald-600">۱۹.۸۵</p>
            <p className="mt-2 text-xs text-slate-500">رتبه ۱ در کلاس ۱۲-الف</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">کلاس آنلاین امروز</span>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                <Video className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-lg font-black text-slate-900">فیزیک ۳ (حرکت‌شناسی)</p>
            <p className="mt-2 text-xs text-blue-600 font-semibold">ساعت ۱۴:۰۰ در بستر LiveKit</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">حضور و غیاب کل</span>
              <div className="rounded-xl bg-purple-50 p-2 text-purple-600">
                <CheckCircle className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۱۰۰٪ حاضر</p>
            <p className="mt-2 text-xs text-slate-500">بدون غیبت و تأخیر در نیمسال</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">پیام‌های کلاسی جدید</span>
              <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                <MessageSquare className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۳ پیام</p>
            <p className="mt-2 text-xs text-slate-500">در کانال درسی هندسه تحلیلی</p>
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>برنامه هفتگی کلاس‌ها</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              مشاهده زمان‌بندی زنگ‌های درسی، اساتید مربوطه و لینک کلاس‌های آنلاین وبیناری.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-2">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>کارنامه و ریز نمرات تحصیلی</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              مشاهده نمرات مستمر، امتحانات ماهانه، میان‌ترم و نمودارهای تحلیلی روند پیشرفت درسی.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-2">
              <BookOpen className="h-4 w-4 text-purple-600" />
              <span>تکالیف و منابع آموزشی</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              دانلود جزوات اساتید، ارسال فایل‌های تکالیف و دریافت بازخورد و نمرات کلاسی.
            </p>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
