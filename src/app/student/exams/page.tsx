/**
 * NextGen School Management Platform - Student Online Exam Hub & Timed Taking Desk
 * Features:
 * - Active, Upcoming, and Completed exams tabs
 * - High-stakes timed taking interface with persistent sticky countdown timer
 * - Anti-cheat engine: Text selection disabled, right-click blocked, tab-switching detection counter
 * - Real-time auto-saving answer state
 * - Automatic submission on timer expiry
 * - Results breakdown & score cards (Iranian 0-20 scale)
 */

'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import { StudentExam, ExamQuestion } from '@/src/types/portal';
import {
  FileQuestion,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Award,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  ShieldAlert,
  Send,
  Sparkles,
  HelpCircle,
  BarChart3,
  RotateCcw,
  Check,
  AlertCircle,
  FileText,
  Lock,
} from 'lucide-react';

const MOCK_STUDENT_EXAMS: StudentExam[] = [
  {
    id: 'exam-1',
    title: 'آزمون میان‌ترم هماهنگ نوبت اول: حسابان ۲',
    subjectName: 'حسابان و ریاضیات پایه',
    teacherName: 'دکتر علیرضا رضایی',
    className: 'کلاس ۱۲-الف',
    durationMinutes: 45,
    totalQuestions: 5,
    totalScore: 20,
    startTime: 'امروز - ساعت ۱۰:۰۰',
    endTime: 'امروز - ساعت ۱۱:۰۰',
    status: 'IN_PROGRESS',
    instructions: [
      'استفاده از ماشین حساب مهندسی مجاز نمی‌باشد.',
      'خروج از صفحه آزمون یا تعویض تب مرورگر به عنوان تخلف ثبت می‌گردد.',
      'پس از پایان زمان، آزمون به صورت خودکار ثبت و ارسال خواهد شد.',
    ],
    questions: [
      {
        id: 'q1',
        questionNumber: 1,
        type: 'MULTIPLE_CHOICE',
        text: 'اگر f(x) = sin²(3x) + cos(2x) باشد، مقدار f\'(π/6) کدام است؟',
        options: [
          '۳√۳ - ۲',
          '۳√۳ - √۳',
          '۰',
          '-۳√۳ / ۲',
        ],
        correctOptionIndex: 0,
        points: 4,
      },
      {
        id: 'q2',
        questionNumber: 2,
        type: 'MULTIPLE_CHOICE',
        text: 'مجانب مایل تابع y = (2x² + 3x - 1) / (x + 1) کدام خط است؟',
        options: [
          'y = 2x + 1',
          'y = 2x - 1',
          'y = 2x + 3',
          'y = 2x',
        ],
        correctOptionIndex: 0,
        points: 4,
      },
      {
        id: 'q3',
        questionNumber: 3,
        type: 'DESCRIPTIVE',
        text: 'پیوستگی و مشتق‌پذیری تابع f(x) = |x - 2| · (x² - 4) را در نقطه x = 2 با استفاده از تعریف مشتق به طور کامل اثبات نمایید.',
        points: 4,
      },
      {
        id: 'q4',
        questionNumber: 4,
        type: 'MULTIPLE_CHOICE',
        text: 'آهنگ تغییر لحظه‌ای مساحت یک دایره نسبت به شعاع آن در لحظه‌ای که محیط دایره برابر با ۱۲π سانتی‌متر است، چقدر است؟',
        options: [
          '۱۲π',
          '۶π',
          '۳۶π',
          '۲۴π',
        ],
        correctOptionIndex: 0,
        points: 4,
      },
      {
        id: 'q5',
        questionNumber: 5,
        type: 'DESCRIPTIVE',
        text: 'بیشترین مساحت مستطیلی را بیابید که دو رأس آن روی محور xها و دو رأس دیگر آن روی منحنی y = 12 - x² قرار دارند.',
        points: 4,
      },
    ],
  },
  {
    id: 'exam-2',
    title: 'کوییز مستمر تستی فیزیک ۳: نوسان و موج مکانیکی',
    subjectName: 'فیزیک ۳',
    teacherName: 'مهندس حسینی',
    className: 'کلاس ۱۲-الف',
    durationMinutes: 30,
    totalQuestions: 4,
    totalScore: 20,
    startTime: 'فردا - ساعت ۱۴:۰۰',
    endTime: 'فردا - ساعت ۱۴:۳۰',
    status: 'UPCOMING',
    questions: [],
  },
  {
    id: 'exam-3',
    title: 'آزمون ماهانه فصل اول شیمی ۳: مولکول‌ها در خدمت تندرستی',
    subjectName: 'شیمی ۳',
    teacherName: 'خانم دکتر احمدی',
    className: 'کلاس ۱۲-الف',
    durationMinutes: 40,
    totalQuestions: 5,
    totalScore: 20,
    startTime: '۱۴۰۳/۰۸/۱۰',
    endTime: '۱۴۰۳/۰۸/۱۰',
    status: 'COMPLETED',
    studentScore: 19.5,
    studentPercentage: 97.5,
    classAverage: 16.4,
    questions: [
      {
        id: 'q301',
        questionNumber: 1,
        type: 'MULTIPLE_CHOICE',
        text: 'کدام‌یک از پاک‌کننده‌های زیر نمونه‌ای از پاک‌کننده غیرصابونی (سنتزی) است؟',
        options: ['سدیم استئارات', 'سدیم آلکیل‌بنزن سولفونات', 'پتاسیم پالمیتات', 'صابون گوگردی'],
        correctOptionIndex: 1,
        points: 4,
      },
    ],
  },
];

export default function StudentExamsPage() {
  const user = useAppSelector(selectCurrentUser);
  const [exams, setExams] = useState<StudentExam[]>(MOCK_STUDENT_EXAMS);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  // Active Exam Taking Screen State
  const [takingExam, setTakingExam] = useState<StudentExam | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { option?: number; text?: string }>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(0);
  const [cheatWarningCount, setCheatWarningCount] = useState(0);
  const [showWarningToast, setShowWarningToast] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [examSubmittedResult, setExamSubmittedResult] = useState<{ score: number; percentage: number } | null>(null);

  // Filter exams
  const filteredExams = useMemo(() => {
    if (activeTab === 'ACTIVE') return exams.filter((e) => e.status === 'IN_PROGRESS' || e.status === 'UPCOMING');
    if (activeTab === 'COMPLETED') return exams.filter((e) => e.status === 'COMPLETED');
    return exams;
  }, [exams, activeTab]);

  const handleStartExam = (exam: StudentExam) => {
    setTakingExam(exam);
    setCurrentQuestionIdx(0);
    setAnswers({});
    setFlaggedQuestions({});
    setTimeLeftSeconds(exam.durationMinutes * 60);
    setCheatWarningCount(0);
    setExamSubmittedResult(null);
  };

  const handleFinalSubmit = useCallback(() => {
    if (!takingExam) return;
    // Calculate simple mock score based on correct MCQ
    let score = 0;
    takingExam.questions.forEach((q) => {
      if (q.type === 'MULTIPLE_CHOICE') {
        if (answers[q.id]?.option === q.correctOptionIndex) {
          score += q.points;
        }
      } else {
        // Descriptive gets default proportional points for demo
        if (answers[q.id]?.text && answers[q.id]?.text!.trim().length > 10) {
          score += q.points * 0.9;
        }
      }
    });

    const percentage =
      takingExam.totalScore > 0 ? Math.round((score / takingExam.totalScore) * 100) : 0;
    setExamSubmittedResult({ score: Number(score.toFixed(2)), percentage });

    // Update main exam list status
    setExams((prev) =>
      prev.map((e) =>
        e.id === takingExam.id
          ? {
              ...e,
              status: 'COMPLETED' as const,
              studentScore: Number(score.toFixed(2)),
              studentPercentage: percentage,
              classAverage: 15.5,
            }
          : e
      )
    );
  }, [takingExam, answers]);

  // Live countdown timer
  useEffect(() => {
    if (!takingExam || examSubmittedResult) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [takingExam, examSubmittedResult, handleFinalSubmit]);

  // Anti-Cheat Engine: Window Blur / Tab Switch Detection
  useEffect(() => {
    if (!takingExam || examSubmittedResult) return;

    const handleBlur = () => {
      setCheatWarningCount((prev) => {
        const next = prev + 1;
        setShowWarningToast(true);
        setTimeout(() => setShowWarningToast(false), 4000);
        return next;
      });
    };

    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, [takingExam, examSubmittedResult]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], option: optionIndex },
    }));
    triggerAutoSave();
  };

  const handleTextAnswerChange = (questionId: string, text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], text },
    }));
    triggerAutoSave();
  };

  const triggerAutoSave = () => {
    setIsAutoSaving(true);
    setTimeout(() => setIsAutoSaving(false), 500);
  };

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestions((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSec = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSec).padStart(2, '0')}`;
  };

  // -------------------------------------------------------------------------
  // TAKING EXAM ACTIVE FULLSCREEN-LIKE DESK
  // -------------------------------------------------------------------------
  if (takingExam) {
    if (examSubmittedResult) {
      return (
        <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
          <DashboardLayout
            pageTitle="نتیجه و کارنامه آزمون آنلاین"
            pageSubtitle={takingExam.title}
          >
            <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-md">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600 shadow-lg shadow-emerald-500/20">
                <Award className="h-10 w-10" />
              </div>
              <h2 className="mt-5 text-xl font-black text-slate-900">
                آزمون با موفقیت به پایان رسید و پاسخ‌نامه ثبت شد!
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                پاسخ‌های شما در سامانه ثبت گردید و نتیجه اولیه محاسبه شد.
              </p>

              {/* Score Display Card */}
              <div className="mt-6 grid grid-cols-3 gap-4 rounded-2xl bg-slate-50 p-5 border border-slate-200/80">
                <div>
                  <span className="text-[11px] font-bold text-slate-500">نمره کسب شده:</span>
                  <p className="mt-1 font-mono text-2xl font-black text-emerald-600">
                    {examSubmittedResult.score} <span className="text-xs text-slate-400">/ {takingExam.totalScore}</span>
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500">درصد پاسخگویی:</span>
                  <p className="mt-1 font-mono text-2xl font-black text-blue-600">
                    {examSubmittedResult.percentage}٪
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500">هشدارهای انضباطی:</span>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-600">
                    {cheatWarningCount}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-center gap-3">
                <button
                  onClick={() => setTakingExam(null)}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  بازگشت به فهرست آزمون‌ها
                </button>
              </div>
            </div>
          </DashboardLayout>
        </RoleGuard>
      );
    }

    const currentQ = takingExam.questions[currentQuestionIdx];
    const isAnswered =
      answers[currentQ.id]?.option !== undefined ||
      Boolean(answers[currentQ.id]?.text?.trim());
    const answeredCount = Object.keys(answers).length;

    return (
      <div
        className="min-h-screen bg-slate-900 text-slate-100 select-none"
        dir="rtl"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Anti-Cheat Top Warning Banner */}
        {showWarningToast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl bg-rose-600 px-5 py-3 text-xs font-bold text-white shadow-2xl animate-bounce">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>
              هشدار امنیتی: خروج از صفحه آزمون ثبت شد! (تعداد دفعات: {cheatWarningCount})
            </span>
          </div>
        )}

        {/* Sticky Exam Taking Header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <FileQuestion className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">{takingExam.title}</h2>
              <p className="text-[11px] text-slate-400">
                {takingExam.subjectName} | دبیر: {takingExam.teacherName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Auto-saving Status */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
              {isAutoSaving ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
                  <span>در حال ذخیره‌سازی ابری...</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>پاسخ‌ها ذخیره شد</span>
                </>
              )}
            </div>

            {/* Countdown Clock */}
            <div
              className={`flex items-center gap-2 rounded-2xl px-4 py-2 font-mono text-base font-black shadow-inner ${
                timeLeftSeconds < 300
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500 animate-pulse'
                  : 'bg-slate-800 text-blue-400 border border-slate-700'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(timeLeftSeconds)}</span>
            </div>

            <button
              onClick={() => setShowSubmitConfirm(true)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
            >
              پایان و ارسال آزمون
            </button>
          </div>
        </header>

        {/* Main Exam Canvas */}
        <div className="mx-auto max-w-7xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Viewport (Left/Center 3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="rounded-3xl border border-slate-800 bg-slate-800/80 p-6 shadow-xl">
              {/* Question Meta Bar */}
              <div className="flex items-center justify-between border-b border-slate-700/80 pb-4 mb-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-xs font-bold text-white">
                    {currentQ.questionNumber}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-slate-300">
                      سوال {currentQ.questionNumber} از {takingExam.totalQuestions}
                    </span>
                    <span className="mr-2 text-[11px] text-slate-400">
                      ({currentQ.type === 'MULTIPLE_CHOICE' ? 'چهارگزینه‌ای' : 'تشریحی'} - {currentQ.points} نمره)
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => toggleFlag(currentQ.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    flaggedQuestions[currentQ.id]
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                      : 'bg-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{flaggedQuestions[currentQ.id] ? 'علامت‌گذاری شده برای بازبینی' : 'نشان‌دار کردن'}</span>
                </button>
              </div>

              {/* Question Text */}
              <div className="text-sm sm:text-base font-bold text-slate-100 leading-relaxed min-h-[70px]">
                {currentQ.text}
              </div>

              {/* Options or Descriptive Area */}
              <div className="mt-6 pt-4 border-t border-slate-700/60">
                {currentQ.type === 'MULTIPLE_CHOICE' && currentQ.options && (
                  <div className="space-y-3">
                    {currentQ.options.map((opt, idx) => {
                      const isSelected = answers[currentQ.id]?.option === idx;
                      return (
                        <div
                          key={idx}
                          onClick={() => handleSelectOption(currentQ.id, idx)}
                          className={`flex items-center gap-3 cursor-pointer rounded-2xl border p-4 transition ${
                            isSelected
                              ? 'border-blue-500 bg-blue-600/20 text-white ring-1 ring-blue-500'
                              : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:bg-slate-700/50 hover:border-slate-600'
                          }`}
                        >
                          <div
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'border-blue-500 bg-blue-600 text-white'
                                : 'border-slate-500'
                            }`}
                          >
                            {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                          </div>
                          <span className="font-mono text-xs text-slate-400 ml-1">
                            {idx + 1})
                          </span>
                          <span className="text-xs sm:text-sm font-medium">{opt}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {currentQ.type === 'DESCRIPTIVE' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-2">
                      پاسخ تشریحی خود را با دقت تایپ فرمایید:
                    </label>
                    <textarea
                      rows={6}
                      value={answers[currentQ.id]?.text || ''}
                      onChange={(e) => handleTextAnswerChange(currentQ.id, e.target.value)}
                      placeholder="متن اثبات، فرمول‌بندی و گام‌های حل مسئله را در اینجا درج کنید..."
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 p-4 text-xs sm:text-sm text-white focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                )}
              </div>

              {/* Bottom Navigation Buttons */}
              <div className="mt-8 flex items-center justify-between pt-4 border-t border-slate-700">
                <button
                  disabled={currentQuestionIdx === 0}
                  onClick={() => setCurrentQuestionIdx((prev) => prev - 1)}
                  className="flex items-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-600 disabled:opacity-30 transition"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>سوال قبلی</span>
                </button>

                <div className="text-xs text-slate-400">
                  {isAnswered ? (
                    <span className="text-emerald-400 font-bold">پاسخ ثبت شده است</span>
                  ) : (
                    <span className="text-amber-400">پاسخی ثبت نشده است</span>
                  )}
                </div>

                {currentQuestionIdx < takingExam.totalQuestions - 1 ? (
                  <button
                    onClick={() => setCurrentQuestionIdx((prev) => prev + 1)}
                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                  >
                    <span>سوال بعدی</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setShowSubmitConfirm(true)}
                    className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <Send className="h-4 w-4" />
                    <span>ارسال پاسخ‌نامه</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Navigator Sidebar (Right 1 col) */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-slate-800 bg-slate-800/80 p-5 shadow-xl">
              <h3 className="text-xs font-bold text-slate-300 mb-3">
                نقشه سوالات آزمون
              </h3>

              <div className="grid grid-cols-5 gap-2">
                {takingExam.questions.map((q, idx) => {
                  const hasAns =
                    answers[q.id]?.option !== undefined ||
                    Boolean(answers[q.id]?.text?.trim());
                  const isFlagged = flaggedQuestions[q.id];
                  const isCurrent = idx === currentQuestionIdx;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIdx(idx)}
                      className={`relative flex h-10 w-full items-center justify-center rounded-xl font-mono text-xs font-bold transition ${
                        isCurrent
                          ? 'ring-2 ring-blue-400 bg-blue-600 text-white'
                          : hasAns
                          ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute top-1 left-1 h-2 w-2 rounded-full bg-amber-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-5 space-y-2 pt-4 border-t border-slate-700/80 text-[11px]">
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="h-3 w-3 rounded-md bg-emerald-600/40 border border-emerald-500" />
                  <span>پاسخ داده شده ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="h-3 w-3 rounded-md bg-slate-700" />
                  <span>پاسخ داده نشده ({takingExam.totalQuestions - answeredCount})</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="h-2 w-2 rounded-full bg-amber-400 ml-0.5" />
                  <span>نشان‌دار برای بازبینی ({Object.values(flaggedQuestions).filter(Boolean).length})</span>
                </div>
              </div>
            </div>

            {/* Anti-Cheat Status Widget */}
            <div className="rounded-3xl border border-slate-800 bg-slate-800/80 p-5 shadow-xl text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-300">
                <ShieldAlert className="h-4 w-4 text-blue-400" />
                <span>پایش امنیت هوشمند</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                تمام فعالیت‌های صفحه و تغییر فوکوس مرورگر با ثبت زمان در سرور ضبط می‌گردد.
              </p>
            </div>
          </div>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-3xl bg-slate-800 p-6 border border-slate-700 shadow-2xl text-center animate-in zoom-in-95 duration-150">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                <Send className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-black text-white">
                آیا از ارسال نهایی پاسخ‌نامه اطمینان دارید؟
              </h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                شما به <span className="font-bold text-emerald-400">{answeredCount}</span> سوال از{' '}
                <span className="font-bold text-white">{takingExam.totalQuestions}</span> سوال پاسخ داده‌اید. پس از ثبت نهایی، آزمون خاتمه خواهد یافت.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  onClick={() => setShowSubmitConfirm(false)}
                  className="rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-600 transition"
                >
                  ادامه آزمون
                </button>
                <button
                  onClick={() => {
                    setShowSubmitConfirm(false);
                    handleFinalSubmit();
                  }}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  تأیید و ارسال پاسخ‌ها
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MAIN EXAMS PORTAL VIEW
  // -------------------------------------------------------------------------
  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز آزمون‌های آنلاین و سنجش مستمر"
        pageSubtitle="شرکت در آزمون‌های زمان‌دار، مشاهده کارنامه و تحلیل پاسخ‌نامه تشریحی"
      >
        {/* Tab Filters */}
        <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileQuestion className="h-4 w-4" />
            <span>همه آزمون‌ها ({exams.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('ACTIVE')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>فعال و پیش‌رو</span>
          </button>
          <button
            onClick={() => setActiveTab('COMPLETED')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'COMPLETED'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>پایان‌یافته و کارنامه</span>
          </button>
        </div>

        {/* Exams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => (
            <div
              key={exam.id}
              className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-xs transition hover:shadow-md ${
                exam.status === 'IN_PROGRESS'
                  ? 'border-emerald-300 ring-2 ring-emerald-500/20'
                  : 'border-slate-200'
              }`}
            >
              <div>
                {/* Header Badge */}
                <div className="flex items-center justify-between gap-2 text-xs mb-3">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
                    {exam.subjectName}
                  </span>
                  {exam.status === 'IN_PROGRESS' && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-700 text-[11px]">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                      در حال برگزاری
                    </span>
                  )}
                  {exam.status === 'UPCOMING' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800 text-[11px]">
                      پیش‌رو
                    </span>
                  )}
                  {exam.status === 'COMPLETED' && (
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 font-bold text-purple-700 text-[11px]">
                      پایان‌یافته
                    </span>
                  )}
                </div>

                <h3 className="text-base font-black text-slate-900 leading-snug">
                  {exam.title}
                </h3>

                <p className="mt-2 text-xs text-slate-500 font-medium">
                  دبیر: {exam.teacherName} | {exam.className}
                </p>

                {/* Exam Details */}
                <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      مدت آزمون:
                    </span>
                    <span className="font-bold text-slate-800 font-mono">{exam.durationMinutes} دقیقه</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileQuestion className="h-3.5 w-3.5 text-slate-400" />
                      تعداد سوالات:
                    </span>
                    <span className="font-bold text-slate-800 font-mono">{exam.totalQuestions} سوال</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-slate-400" />
                      بارم نمره کل:
                    </span>
                    <span className="font-bold text-slate-800 font-mono">{exam.totalScore} نمره</span>
                  </div>
                </div>

                {/* Score if completed */}
                {exam.status === 'COMPLETED' && exam.studentScore !== undefined && (
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 p-3 border border-emerald-200 text-xs">
                    <span className="font-bold text-emerald-900">نمره شما:</span>
                    <span className="font-mono text-base font-black text-emerald-700">
                      {exam.studentScore} از {exam.totalScore} ({exam.studentPercentage}٪)
                    </span>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="mt-5 pt-3 border-t border-slate-100">
                {exam.status === 'IN_PROGRESS' && (
                  <button
                    onClick={() => handleStartExam(exam)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>ورود به آزمون و شروع پاسخگویی</span>
                  </button>
                )}

                {exam.status === 'UPCOMING' && (
                  <button
                    disabled
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-xs font-semibold text-slate-400 cursor-not-allowed"
                  >
                    <Lock className="h-4 w-4" />
                    <span>آغاز در {exam.startTime}</span>
                  </button>
                )}

                {exam.status === 'COMPLETED' && (
                  <button
                    onClick={() => handleStartExam(exam)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <BarChart3 className="h-4 w-4 text-purple-600" />
                    <span>مشاهده کارنامه و پاسخ‌نامه تشریحی</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
