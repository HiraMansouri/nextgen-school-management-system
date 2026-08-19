/**
 * NextGen School Management Platform - Student Official Karnameh Sheet (کارنامه رسمی تحصیلی)
 * Compliant with Iranian Ministry of Education (آموزش و پرورش) standard grading:
 * - Student National ID, Student Code, Grade Level, Stream (ریاضی و فیزیک)
 * - Subject credits, Midterm (مستمر), Final (پایانی), Computed Final Score, Passing status
 * - Weighted Grade Point Average (معدل کل با احتساب ضرایب)
 * - Class Ranking and 20.00 Discipline Score
 * - Digital School Seal and Official Lock Indicator
 * - High-fidelity printable report card view
 */

'use client';

import React, { useState } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  FileSpreadsheet,
  Award,
  ShieldCheck,
  Printer,
  Download,
  Calendar,
  User,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Lock,
  School,
  Building,
} from 'lucide-react';

interface SubjectGradeEntry {
  id: string;
  name: string;
  code: string;
  credits: number;
  continuousScore: number; // مستمر (۰-۲۰)
  finalScore: number; // پایانی (۰-۲۰)
  totalComputedScore: number; // نمره نهایی
  isPassed: boolean;
  qualitativeDesc: 'خیلی خوب' | 'خوب' | 'قابل قبول' | 'نیاز به تلاش';
}

const MOCK_REPORT_CARD_SUBJECTS: SubjectGradeEntry[] = [
  {
    id: 'sub-1',
    name: 'حسابان ۲',
    code: 'MATH-1201',
    credits: 4,
    continuousScore: 19.5,
    finalScore: 19.0,
    totalComputedScore: 19.25,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-2',
    name: 'فیزیک ۳ و آزمایشگاه',
    code: 'PHYS-1202',
    credits: 3,
    continuousScore: 20.0,
    finalScore: 19.5,
    totalComputedScore: 19.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-3',
    name: 'شیمی ۳ و آزمایشگاه',
    code: 'CHEM-1203',
    credits: 3,
    continuousScore: 19.0,
    finalScore: 18.5,
    totalComputedScore: 18.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-4',
    name: 'هندسه ۳',
    code: 'GEOM-1204',
    credits: 2,
    continuousScore: 20.0,
    finalScore: 20.0,
    totalComputedScore: 20.0,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-5',
    name: 'ریاضیات گسسته',
    code: 'DMTH-1205',
    credits: 2,
    continuousScore: 18.5,
    finalScore: 19.0,
    totalComputedScore: 18.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-6',
    name: 'فارسی و نگارش ۳',
    code: 'LIT-1206',
    credits: 2,
    continuousScore: 19.0,
    finalScore: 18.5,
    totalComputedScore: 18.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-7',
    name: 'دین و زندگی ۳',
    code: 'REL-1207',
    credits: 2,
    continuousScore: 20.0,
    finalScore: 20.0,
    totalComputedScore: 20.0,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-8',
    name: 'زبان خارجی ۳ (انگلیسی)',
    code: 'ENG-1208',
    credits: 2,
    continuousScore: 20.0,
    finalScore: 19.5,
    totalComputedScore: 19.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-9',
    name: 'عربی، زبان قرآن ۳',
    code: 'ARB-1209',
    credits: 2,
    continuousScore: 19.5,
    finalScore: 19.0,
    totalComputedScore: 19.25,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-10',
    name: 'سلامت و بهداشت',
    code: 'HLT-1210',
    credits: 1,
    continuousScore: 20.0,
    finalScore: 20.0,
    totalComputedScore: 20.0,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-11',
    name: 'تربیت بدنی ۳',
    code: 'PE-1211',
    credits: 1,
    continuousScore: 20.0,
    finalScore: 20.0,
    totalComputedScore: 20.0,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
  {
    id: 'sub-12',
    name: 'مدیریت خانواده و سبک زندگی',
    code: 'MGT-1212',
    credits: 1,
    continuousScore: 20.0,
    finalScore: 19.5,
    totalComputedScore: 19.75,
    isPassed: true,
    qualitativeDesc: 'خیلی خوب',
  },
];

export default function StudentReportCardPage() {
  const user = useAppSelector(selectCurrentUser);
  const [selectedTerm, setSelectedTerm] = useState<'TERM_1' | 'TERM_2' | 'ANNUAL'>('TERM_1');
  const [subjects] = useState<SubjectGradeEntry[]>(MOCK_REPORT_CARD_SUBJECTS);

  // Compute Weighted GPA
  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const totalWeightedScore = subjects.reduce(
    (sum, s) => sum + s.totalComputedScore * s.credits,
    0
  );
  const weightedGPA = totalCredits > 0 ? (totalWeightedScore / totalCredits).toFixed(2) : '---';
  const disciplineScore = '۱۹.۷۵';

  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="کارنامه رسمی و ریز نمرات ارزشیابی تحصیلی"
        pageSubtitle="فرم مصوب وزارت آموزش و پرورش با تأییدیه الکترونیکی و مهر دیجیتال مدرسه"
      >
        {/* Top Control Bar: Term Selection & Export */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4.5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-700">انتخاب نوبت ارزشیابی:</span>
            <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setSelectedTerm('TERM_1')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedTerm === 'TERM_1'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                نوبت اول (دی‌ماه)
              </button>
              <button
                onClick={() => setSelectedTerm('TERM_2')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedTerm === 'TERM_2'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                نوبت دوم (خرداد‌ماه)
              </button>
              <button
                onClick={() => setSelectedTerm('ANNUAL')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedTerm === 'ANNUAL'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                کارنامه سالانه نهایی
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
            >
              <Printer className="h-4 w-4" />
              <span>چاپ فرم رسمی کارنامه</span>
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* OFFICIAL MINISTRY KARNAMEH SHEET */}
        {/* ------------------------------------------------------------------ */}
        <div className="rounded-3xl border-2 border-slate-300 bg-white p-6 sm:p-10 shadow-lg text-slate-900 print:border-none print:shadow-none print:p-0">
          {/* Official Sheet Header */}
          <div className="border-b-2 border-slate-900 pb-6 text-center">
            <div className="flex items-center justify-between">
              <div className="text-right text-[11px] space-y-1 text-slate-600 font-mono">
                <p>کد مدرسه: <span className="font-bold text-slate-900">۹۸۱۴۲۰۱۵</span></p>
                <p>کد منطقه: <span className="font-bold text-slate-900">منطقه ۶ تهران</span></p>
                <p>تاریخ صدور: <span className="font-bold text-slate-900">۱۴۰۳/۱۰/۲۸</span></p>
              </div>

              <div>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-900 mb-1.5 border border-slate-300">
                  <School className="h-6 w-6" />
                </div>
                <h2 className="text-xs font-bold text-slate-500">
                  جمهوری اسلامی ایران - وزارت آموزش و پرورش
                </h2>
                <h1 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                  دبیرستان دوره دوم هوشمند نمونه نیکان
                </h1>
                <p className="text-xs font-bold text-blue-700 mt-1">
                  کارنامه ارزشیابی تحصیلی و تربیتی دانش‌آموز - سال تحصیلی ۱۴۰۴-۱۴۰۳
                </p>
              </div>

              <div className="text-left text-[11px] space-y-1 text-slate-600 font-mono">
                <p>نوبت: <span className="font-bold text-slate-900">{selectedTerm === 'TERM_1' ? 'نوبت اول' : selectedTerm === 'TERM_2' ? 'نوبت دوم' : 'سالانه'}</span></p>
                <p>کد دانش‌آموز: <span className="font-bold text-slate-900">{user?.id ? 'ST-' + user.id.slice(0, 5) : 'ST-10492'}</span></p>
                <p className="flex items-center gap-1 text-emerald-700 font-bold justify-end">
                  <Lock className="h-3 w-3" />
                  <span>تأیید نهایی و قفل</span>
                </p>
              </div>
            </div>

            {/* Student Info Identification Strip */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200 text-right text-xs">
              <div>
                <span className="text-slate-500">نام و نام خانوادگی:</span>
                <p className="font-bold text-slate-900 mt-0.5">{user?.fullName || 'امیررضا محمدی'}</p>
              </div>
              <div>
                <span className="text-slate-500">کد ملی:</span>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{user?.nationalCode || '۰۰۱۲۳۴۵۶۷۸'}</p>
              </div>
              <div>
                <span className="text-slate-500">پایه و رشته تحصیلی:</span>
                <p className="font-bold text-slate-900 mt-0.5">دوازدهم - ریاضی و فیزیک</p>
              </div>
              <div>
                <span className="text-slate-500">کلاس:</span>
                <p className="font-bold text-slate-900 mt-0.5">کلاس ۱۲-الف</p>
              </div>
            </div>
          </div>

          {/* Grades Matrix Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="border-y-2 border-slate-900 bg-slate-100 text-slate-800 font-bold">
                  <th className="py-3 px-3 w-12 text-center">ردیف</th>
                  <th className="py-3 px-3">عنوان درس</th>
                  <th className="py-3 px-3 text-center">کد درس</th>
                  <th className="py-3 px-3 text-center">تعداد واحد (ضریب)</th>
                  <th className="py-3 px-3 text-center">نمره مستمر (از ۲۰)</th>
                  <th className="py-3 px-3 text-center">نمره پایانی (از ۲۰)</th>
                  <th className="py-3 px-3 text-center">نمره نهایی</th>
                  <th className="py-3 px-3 text-center">نتیجه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {subjects.map((sub, index) => (
                  <tr key={sub.id} className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500">{index + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{sub.name}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500">{sub.code}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">{sub.credits}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-800">
                      {typeof sub.continuousScore === 'number' && !isNaN(sub.continuousScore)
                        ? sub.continuousScore.toFixed(2)
                        : '---'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-800">
                      {typeof sub.finalScore === 'number' && !isNaN(sub.finalScore)
                        ? sub.finalScore.toFixed(2)
                        : '---'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-black text-blue-700 bg-blue-50/50">
                      {typeof sub.totalComputedScore === 'number' && !isNaN(sub.totalComputedScore)
                        ? sub.totalComputedScore.toFixed(2)
                        : '---'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {sub.qualitativeDesc}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Academic Totals & Summary Strip */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-white p-5 border-2 border-blue-200">
            <div>
              <span className="text-xs font-bold text-slate-600">مجموع واحدهای گذرانده:</span>
              <p className="mt-1 font-mono text-xl font-black text-slate-900">
                {totalCredits} واحد
              </p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-600">معدل کل وزنی (GPA):</span>
              <p className="mt-1 font-mono text-2xl font-black text-emerald-600">
                {weightedGPA}
              </p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-600">نمره انضباط و شایستگی:</span>
              <p className="mt-1 font-mono text-2xl font-black text-blue-700">
                {disciplineScore}
              </p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-600">رتبه در کلاس / پایه:</span>
              <p className="mt-1 font-mono text-xl font-black text-purple-700">
                رتبه ۱ <span className="text-xs font-normal text-slate-500">(از ۲۸ نفر)</span>
              </p>
            </div>
          </div>

          {/* Official Signatures & Digital Seal */}
          <div className="mt-10 pt-6 border-t-2 border-slate-900 grid grid-cols-3 gap-6 text-center text-xs">
            <div className="space-y-6">
              <p className="font-bold text-slate-700">مهر و امضای مشاور تحصیلی</p>
              <div className="h-12 flex items-center justify-center text-slate-400 font-serif italic text-xs">
                (امضای دیجیتال ثبت گردید)
              </div>
            </div>

            <div className="space-y-6">
              <p className="font-bold text-slate-700">امضای معاون آموزشی</p>
              <div className="h-12 flex items-center justify-center text-slate-400 font-serif italic text-xs">
                (تأییدیه الکترونیکی سیستم)
              </div>
            </div>

            <div className="space-y-6">
              <p className="font-bold text-slate-700">مهر رسمی و امضای مدیر مدرسه</p>
              <div className="h-12 flex items-center justify-center">
                <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-emerald-600 bg-emerald-50 px-4 py-2 font-mono text-emerald-800 font-black text-[11px] rotate-[-3deg]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>دبیرستان نیکان - مهر دیجیتال</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
