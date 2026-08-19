/**
 * NextGen School Management Platform - Teacher Dashboard
 */

'use client';

import React from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  CheckSquare,
  FileSpreadsheet,
  Video,
  AlertTriangle,
  Users,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function TeacherDashboardPage() {
  const user = useAppSelector(selectCurrentUser);

  return (
    <RoleGuard allowedRoles={['TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز کار و داشبورد اساتید"
        pageSubtitle={`استاد گرامی ${user?.fullName || ''} | مدیریت کلاس‌ها، حضور و غیاب روزانه و ثبت نمرات`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">کلاس‌های تخصیص‌یافته</span>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۴ کلاس</p>
            <p className="mt-2 text-xs text-slate-500">پایه‌های دهم تا دوازدهم ریاضی و تجربی</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">کلاس آنلاین بعدی</span>
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                <Video className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-lg font-black text-slate-900">حسابان پیشرفته</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600 font-semibold">
              <Clock className="h-3.5 w-3.5" />
              <span>امروز ساعت ۱۱:۳۰ (اتاق LiveKit آماده)</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">وضعیت ثبت حضور امروز</span>
              <div className="rounded-xl bg-purple-50 p-2 text-purple-600">
                <CheckSquare className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-emerald-600">تکمیل شده</p>
            <p className="mt-2 text-xs text-slate-500">حضور و غیاب زنگ اول و دوم ثبت گردید</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">ارزشیابی‌های ثبت شده</span>
              <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-slate-900">۱۲ آزمون</p>
            <p className="mt-2 text-xs text-slate-500">مستمر و پایانی نیمسال اول</p>
          </div>
        </div>

        {/* Action Highlights */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            <span>عملیات پرتکرار آموزشی و ارزیابی</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-emerald-600" />
                <span>ثبت سریع حضور و غیاب کلاسی</span>
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                ثبت وضعیت حاضر، غایب یا تأخیر دانش‌آموزان به صورت دسته‌ای و با تأخیر کمتر از ۳۰ میلی‌ثانیه.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>دفتر ثبت وقایع انضباطی و تشویقی</span>
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                ثبت تقدیرنامه‌ها، فعالیت‌های برجسته علمی یا گزارش‌های انضباطی با ارسال فوری اعلان به والدین.
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Video className="h-4 w-4 text-blue-600" />
                <span>شروع پخش کلاس مجازی LiveKit</span>
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                ورود به استودیوی تدریس تصویری با توکن اختصاصی میزبان، قابلیت ضبط ابری و اشتراک تخته سیاه.
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
