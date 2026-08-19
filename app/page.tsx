'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/src/store';
import LoginPage from '@/src/app/(auth)/login/page';
import ArchitectureExplorer from '@/components/ArchitectureExplorer';
import { Layers, ArrowLeft, School, Sparkles, CheckCircle2 } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const [showArchExplorer, setShowArchExplorer] = useState(false);

  useEffect(() => {
    // If already authenticated, redirect straight to user's role dashboard
    if (isAuthenticated && user?.role) {
      switch (user.role) {
        case 'SUPER_ADMIN':
        case 'ADMIN':
        case 'VICE_PRINCIPAL':
          router.replace('/admin/dashboard');
          break;
        case 'TEACHER':
          router.replace('/teacher/dashboard');
          break;
        case 'STUDENT':
          router.replace('/student/dashboard');
          break;
        case 'PARENT':
          router.replace('/parent/dashboard');
          break;
        default:
          break;
      }
    }
  }, [isAuthenticated, user, router]);

  // If the user toggled the technical architecture explorer
  if (showArchExplorer) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between" dir="rtl">
        <div className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <Layers className="w-4 h-4 text-blue-400" />
              <span>کاوشگر فنی و مستندات معماری سامانه (مخصوص ارزیابی مهندسی)</span>
            </div>
            <button
              onClick={() => setShowArchExplorer(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm"
            >
              <span>بازگشت به پورتال ورود مدرسه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <ArchitectureExplorer />

        <footer className="bg-slate-900 border-t border-slate-800 py-3 px-6 text-center text-xs text-slate-400 flex items-center justify-between">
          <span>سامانه مدیریت مدارس هوشمند نیکان &bull; نسخه سازمانی</span>
          <button
            onClick={() => setShowArchExplorer(false)}
            className="text-blue-400 hover:underline text-xs"
          >
            ورود به برنامه اصلی &larr;
          </button>
        </footer>
      </div>
    );
  }

  // Primary Default View: Authentic Production Login & Role Portal
  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-slate-950" dir="rtl">
      {/* Discreet Technical Explorer Switch in top-left banner */}
      <div className="w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 z-40">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="font-semibold text-slate-300">سامانه جامع مدیریت هوشمند مدارس نیکان</span>
          <span className="hidden sm:inline-block text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
            آماده بهره‌برداری پروداکشن
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowArchExplorer(true)}
            className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-medium hover:underline transition"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>مشاهده نمودار معماری فنی سیستم</span>
          </button>
        </div>
      </div>

      {/* Main Login Application */}
      <div className="flex-1">
        <LoginPage />
      </div>
    </div>
  );
}
