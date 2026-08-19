/**
 * NextGen School Management Platform - Parent Behavioral & Disciplinary Records Ledger
 * Features:
 * - Child selector & running 20.00 base score indicator
 * - Categorized merit/demerit incident history with point impact (+1.0, -0.5)
 * - One-click 'تأیید و مشاهده توسط اولیا' (Parent Digital Signature / Acknowledgment)
 * - Filter tabs (همه موارد، تشویق‌ها و امتیازات مثبت، موارد و اخطارهای انضباطی)
 */

'use client';

import React, { useState } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectActiveChild, selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Calendar,
  Clock,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Filter,
  Check,
  Sparkles,
} from 'lucide-react';

interface ParentDisciplinaryEntry {
  id: string;
  incidentType: 'MERIT' | 'DISCIPLINARY';
  title: string;
  description: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  pointImpact: number; // e.g. +0.5, -1.0
  incidentDate: string;
  recordedBy: string;
  isParentAcknowledged: boolean;
  acknowledgedAt?: string | null;
}

const MOCK_INCIDENTS: ParentDisciplinaryEntry[] = [
  {
    id: 'inc-1',
    incidentType: 'MERIT',
    title: 'کسب رتبه اول در المپیاد آزمایشی ریاضی و فیزیک دبیرستان',
    description: 'کسب نمره ممتاز در مرحله آزمایشی المپیاد و همکاری موثر در آموزش همتایان کلاسی در حل مسائل هندسه.',
    severity: 'LOW',
    pointImpact: 1.0,
    incidentDate: '۱۴۰۳/۰۸/۱۴',
    recordedBy: 'دکتر علیرضا رضایی (سرپرست دپارتمان ریاضی)',
    isParentAcknowledged: true,
    acknowledgedAt: '۱۴۰۳/۰۸/۱۵ - ساعت ۱۸:۳۰',
  },
  {
    id: 'inc-2',
    incidentType: 'MERIT',
    title: 'ارائه برتر پروژه آزمایشگاهی در درس شیمی ۳',
    description: 'تحلیل دقیق آزمایش تیتراسیون اسید و باز و تدوین گزارش علمی با رعایت استانداردهای مراجع دانشگاهی.',
    severity: 'LOW',
    pointImpact: 0.5,
    incidentDate: '۱۴۰۳/۰۸/۰۸',
    recordedBy: 'خانم دکتر احمدی (دبیر شیمی)',
    isParentAcknowledged: true,
    acknowledgedAt: '۱۴۰۳/۰۸/۰۹ - ساعت ۲۱:۱۰',
  },
  {
    id: 'inc-3',
    incidentType: 'DISCIPLINARY',
    title: 'تأخیر غیرموجه در ورود به زنگ اول مدرسه (۲۵ دقیقه)',
    description: 'ورود به کلاس پس از پایان حضور و غیاب رسمی. تذکر شفاهی توسط معاونت محترم آموزشی ثبت گردید.',
    severity: 'LOW',
    pointImpact: -0.25,
    incidentDate: '۱۴۰۳/۰۷/۲۹',
    recordedBy: 'آقای کاظمی (معاون انضباطی)',
    isParentAcknowledged: false,
  },
];

export default function ParentDisciplinePage() {
  const user = useAppSelector(selectCurrentUser);
  const activeChild = useAppSelector(selectActiveChild) || {
    id: 'child-1',
    fullName: 'امیررضا محمدی',
    classroomName: 'کلاس ۱۲-الف (ریاضی)',
  };

  const [incidents, setIncidents] = useState<ParentDisciplinaryEntry[]>(MOCK_INCIDENTS);
  const [filterType, setFilterType] = useState<'ALL' | 'MERIT' | 'DISCIPLINARY'>('ALL');
  const [signingId, setSigningId] = useState<string | null>(null);

  const baseScore = 20.0;
  const totalPointChange = incidents.reduce((acc, curr) => acc + curr.pointImpact, 0);
  const currentDisciplineScore = Math.min(20, Math.max(0, baseScore + totalPointChange)).toFixed(2);

  const meritsCount = incidents.filter((i) => i.incidentType === 'MERIT').length;
  const demeritsCount = incidents.filter((i) => i.incidentType === 'DISCIPLINARY').length;

  const filteredIncidents = incidents.filter((item) => {
    if (filterType === 'MERIT') return item.incidentType === 'MERIT';
    if (filterType === 'DISCIPLINARY') return item.incidentType === 'DISCIPLINARY';
    return true;
  });

  const handleAcknowledge = (id: string) => {
    setSigningId(id);
    setTimeout(() => {
      const nowFormatted =
        new Date().toLocaleDateString('fa-IR') +
        ' - ساعت ' +
        new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === id
            ? { ...inc, isParentAcknowledged: true, acknowledgedAt: nowFormatted }
            : inc
        )
      );
      setSigningId(null);
    }, 600);
  };

  return (
    <RoleGuard allowedRoles={['PARENT', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="دفتر انضباطی و سوابق رفتاری فرزند"
        pageSubtitle={`ثبت تشویق‌ها، اخطارها، امتیازات انضباطی و تأییدیه دیجیتال اولیا برای ${activeChild.fullName}`}
      >
        {/* Discipline Gauge Header */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">نمره انضباط جاری</span>
              <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-blue-600">
              {currentDisciplineScore} <span className="text-xs text-slate-400">/ ۲۰.۰۰</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">نمره پایه نیمسال: ۲۰.۰۰</p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">امتیازات تشویقی (Merits)</span>
              <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-600">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-emerald-600">+{meritsCount} مورد</p>
            <p className="mt-1 text-xs text-slate-500">افزایش امتیاز و تقدیرنامه کلاسی</p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">موارد و تذکرات انضباطی</span>
              <div className="rounded-2xl bg-amber-50 p-2.5 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-amber-600">{demeritsCount} مورد</p>
            <p className="mt-1 text-xs text-slate-500">تأخیر در ورود یا عدم رعایت مقررات</p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setFilterType('ALL')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterType === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Filter className="h-4 w-4" />
            <span>تمام سوابق ({incidents.length})</span>
          </button>
          <button
            onClick={() => setFilterType('MERIT')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterType === 'MERIT'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>تشویق‌ها و امتیازات مثبت ({meritsCount})</span>
          </button>
          <button
            onClick={() => setFilterType('DISCIPLINARY')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              filterType === 'DISCIPLINARY'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>موارد و تذکرات انضباطی ({demeritsCount})</span>
          </button>
        </div>

        {/* Incident Ledger List */}
        <div className="space-y-4">
          {filteredIncidents.map((incident) => (
            <div
              key={incident.id}
              className={`rounded-3xl border bg-white p-6 shadow-xs transition hover:shadow-md ${
                incident.incidentType === 'MERIT'
                  ? 'border-emerald-200'
                  : 'border-amber-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {incident.incidentType === 'MERIT' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        <Sparkles className="h-3.5 w-3.5" />
                        تشویقی (+{incident.pointImpact} نمره)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        کسر انضباط ({incident.pointImpact} نمره)
                      </span>
                    )}

                    <span className="text-xs text-slate-400 font-mono">
                      تاریخ: {incident.incidentDate}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-slate-900 leading-snug">
                    {incident.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                    {incident.description}
                  </p>

                  <div className="pt-2 text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>ثبت‌کننده: {incident.recordedBy}</span>
                  </div>
                </div>

                {/* Digital Signature Action */}
                <div className="shrink-0 flex flex-col sm:items-end justify-center">
                  {incident.isParentAcknowledged ? (
                    <div className="rounded-2xl bg-emerald-50 p-3 border border-emerald-200 text-right space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>تأیید و رویت شده توسط ولی</span>
                      </div>
                      {incident.acknowledgedAt && (
                        <p className="text-[10px] text-slate-500 font-mono">
                          {incident.acknowledgedAt}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleAcknowledge(incident.id)}
                      disabled={signingId === incident.id}
                      className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-amber-600/20 hover:bg-amber-700 disabled:opacity-50 transition"
                    >
                      {signingId === incident.id ? (
                        <>
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                          <span>در حال ثبت امضا...</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          <span>تأیید و مشاهده توسط اولیا</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
