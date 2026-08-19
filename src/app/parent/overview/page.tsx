/**
 * NextGen School Management Platform - Parent Multi-Child Unified Dashboard
 * Features:
 * - Top child-switcher bar binding all academic queries to the selected child ID
 * - Real-time attendance gauge (present in period 2, attendance percentage 98.5%)
 * - Running 20-point discipline indicator & behavioral trend
 * - Academic progress cards (GPA, class rank, homework count, upcoming exams)
 * - Recent teacher notes & school counseling guidance
 */

'use client';

import React from 'react';
import Link from 'next/link';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppDispatch, useAppSelector } from '@/src/store';
import {
  selectActiveChild,
  selectCurrentUser,
  setActiveChild,
} from '@/src/store/slices/authSlice';
import { ChildStudentProfile } from '@/src/types/auth';
import {
  GraduationCap,
  Award,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BookOpen,
  FileSpreadsheet,
  MessageSquare,
  ChevronLeft,
  UserCheck,
  TrendingUp,
  ShieldCheck,
  BellRing,
  Sparkles,
} from 'lucide-react';

const MOCK_CHILDREN: ChildStudentProfile[] = [
  {
    id: 'child-1',
    userId: 'u-child-1',
    fullName: 'امیررضا محمدی',
    nationalCode: '0012345678',
    studentCode: 'ST-10492',
    classroomName: 'کلاس ۱۲-الف (ریاضی و فیزیک)',
    gradeLevelName: 'پایه دوازدهم',
    relationshipType: 'FATHER',
  },
  {
    id: 'child-2',
    userId: 'u-child-2',
    fullName: 'سارا محمدی',
    nationalCode: '0023456789',
    studentCode: 'ST-20831',
    classroomName: 'کلاس ۹-ب (متوسطه اول)',
    gradeLevelName: 'پایه نهم',
    relationshipType: 'FATHER',
  },
];

export default function ParentOverviewPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const activeChild = useAppSelector(selectActiveChild) || MOCK_CHILDREN[0];

  const handleSelectChild = (child: ChildStudentProfile) => {
    dispatch(setActiveChild(child));
  };

  const isFirstChild = activeChild.id === 'child-1';

  return (
    <RoleGuard allowedRoles={['PARENT', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز کار و داشبورد اولیای دانش‌آموز"
        pageSubtitle={`پورتال نظارت بر وضعیت تحصیلی، حضور و غیاب، کارنامه و رفتار انضباطی فرزندان`}
      >
        {/* ------------------------------------------------------------------ */}
        {/* MULTI-CHILD SWITCHER BAR */}
        {/* ------------------------------------------------------------------ */}
        <div className="mb-6 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-amber-800">
                  انتخاب فرزند تحت سرپرستی:
                </span>
                <h2 className="text-base font-black text-slate-900">
                  {activeChild.fullName} | {activeChild.classroomName}
                </h2>
              </div>
            </div>

            {/* Child Toggle Buttons */}
            <div className="flex flex-wrap gap-2">
              {MOCK_CHILDREN.map((child) => {
                const isSelected = activeChild.id === child.id;
                return (
                  <button
                    key={child.id}
                    onClick={() => handleSelectChild(child)}
                    className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
                      isSelected
                        ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20 scale-102'
                        : 'border border-amber-200 bg-white text-slate-700 hover:bg-amber-100/50'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4" />
                    <span>{child.fullName}</span>
                    <span
                      className={`text-[10px] ${
                        isSelected ? 'text-amber-100' : 'text-slate-400'
                      }`}
                    >
                      ({child.gradeLevelName})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* KEY ACADEMIC METRICS CARDS */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* GPA Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">معدل تحصیلی کل (GPA)</span>
              <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-600">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-emerald-600">
              {isFirstChild ? '۱۹.۸۵' : '۱۹.۴۰'}
            </p>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
              <span>{isFirstChild ? 'رتبه ۱ در کلاس ۱۲-الف' : 'رتبه ۳ در کلاس ۹-ب'}</span>
            </p>
          </div>

          {/* Attendance Gauge Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">وضعیت حضور امروز</span>
              <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-600">
                <UserCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-base font-black text-slate-900">حاضر در کلاس درس</p>
            </div>
            <p className="mt-1 text-xs text-slate-500">زنگ دوم (فیزیک ۳ با مهندس حسینی)</p>
          </div>

          {/* Discipline Score Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">نمره انضباط جاری</span>
              <div className="rounded-2xl bg-purple-50 p-2.5 text-purple-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-purple-600">
              {isFirstChild ? '۱۹.۷۵' : '۲۰.۰۰'} <span className="text-xs text-slate-400">/ ۲۰</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isFirstChild ? '۲ امتیاز تشویقی ثبت شده' : 'بدون هیچ مورد انضباطی'}
            </p>
          </div>

          {/* Pending Tasks & Exams */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">تکالیف در جریان</span>
              <div className="rounded-2xl bg-amber-50 p-2.5 text-amber-600">
                <Clock className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-amber-600">
              {isFirstChild ? '۲ تکلیف' : '۱ تکلیف'}
            </p>
            <p className="mt-1 text-xs text-slate-500">مهلت تحویل تا پایان هفته</p>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* TEACHER & COUNSELOR NOTES & QUICK ACTIONS */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Teacher Notes (2 cols) */}
          <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <BellRing className="h-5 w-5 text-blue-600" />
                <span>آخرین یادداشت‌های مشاور و دبیران درباره فرزند</span>
              </h3>
              <span className="text-xs text-slate-400">به‌روزرسانی خودکار</span>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl bg-blue-50/60 p-4 border border-blue-100">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-blue-900">
                    دکتر علیرضا رضایی (دبیر حسابان و هندسه)
                  </span>
                  <span className="text-slate-400 font-mono">۱۴۰۳/۰۸/۲۲</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  «مشارکت فعال در حل مسائل تخته و نمره کامل در کوییز اخیر مشتق. انگیزه و پشتکار ایشان در مباحث تحلیلی بسیار ستودنی است.»
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-50/60 p-4 border border-emerald-100">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-emerald-900">
                    استاد نیک‌نام (مشاور ارشد تحصیلی و کنکور)
                  </span>
                  <span className="text-slate-400 font-mono">۱۴۰۳/۰۸/۱۸</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  «برنامه مطالعاتی هفتگی ۴۵ ساعته با موفقیت اجرا شده است. در آزمون جامع آزمایشی رشد تراز ۵۰۰ واحدی در دروس تخصصی ثبت گردید.»
                </p>
              </div>
            </div>
          </div>

          {/* Quick Portal Links (1 col) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-900 mb-3">دسترسی‌های سریع اولیا</h3>
              <div className="space-y-2.5">
                <Link
                  href="/student/report-card"
                  className="flex items-center justify-between rounded-2xl bg-slate-50 p-3.5 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <FileSpreadsheet className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800">مشاهده کارنامه رسمی</span>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-slate-400" />
                </Link>

                <Link
                  href="/parent/discipline"
                  className="flex items-center justify-between rounded-2xl bg-slate-50 p-3.5 border border-slate-200 hover:bg-amber-50 hover:border-amber-200 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span className="text-xs font-bold text-slate-800">دفتر انضباطی و سوابق رفتاری</span>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-slate-400" />
                </Link>

                <Link
                  href="/chat"
                  className="flex items-center justify-between rounded-2xl bg-slate-50 p-3.5 border border-slate-200 hover:bg-purple-50 hover:border-purple-200 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-purple-600" />
                    <span className="text-xs font-bold text-slate-800">پیام مستقیم با دبیران</span>
                  </div>
                  <ChevronLeft className="h-4 w-4 text-slate-400" />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-100 p-3.5 text-center text-xs text-slate-500">
              سامانه پاسخگویی پیامکی مدرسه فعال می‌باشد.
            </div>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
