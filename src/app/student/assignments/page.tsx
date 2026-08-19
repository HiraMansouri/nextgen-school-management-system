/**
 * NextGen School Management Platform - Student Homework & Assignment Desk
 * Filter tabs: Pending (در انتظار انجام), Submitted (تحویل داده شده), Graded (نمره‌دهی شده).
 * Features real-time countdown timers, submission modal with multi-file upload,
 * anti-tamper lock state once graded, late submission handling, and qualitative feedback cards.
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  Paperclip,
  X,
  Lock,
  Award,
  ChevronLeft,
  FileCheck,
  Download,
  Send,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';

interface StudentAssignmentItem {
  id: string;
  title: string;
  subjectName: string;
  teacherName: string;
  description: string;
  dueDate: string; // ISO or formatted date
  dueTimestamp: number; // for timer
  maxScore: number; // 20.00
  allowLateSubmissions: boolean;
  teacherAttachmentUrl?: string;
  teacherAttachmentName?: string;
  status: 'PENDING' | 'SUBMITTED' | 'GRADED';
  submission?: {
    id: string;
    submittedAt: string;
    textContent: string;
    files: { name: string; size: string; url: string }[];
    isLate: boolean;
    score?: number | null;
    qualitativeFeedback?: string | null;
    gradedAt?: string | null;
  };
}

const MOCK_STUDENT_ASSIGNMENTS: StudentAssignmentItem[] = [
  {
    id: 'asg-1',
    title: 'تمرین‌های فصل دوم: مشتق توابع مثلثاتی و کاربردها',
    subjectName: 'حسابان ۲',
    teacherName: 'دکتر علیرضا رضایی',
    description: 'لطفاً مسائل صفحه ۴۵ تا ۴۸ کتاب درسی را به صورت گام‌به‌گام و با دست‌خط خوانا حل نموده و در قالب فایل PDF یا تصویر باکیفیت ارسال فرمایید.',
    dueDate: '۱۴۰۳/۰۸/۲۵ - ساعت ۲۳:۵۹',
    dueTimestamp: Date.now() + 1000 * 60 * 60 * 36, // 36 hours from now
    maxScore: 20,
    allowLateSubmissions: true,
    teacherAttachmentName: 'Hesaban2_Chapter2_Problems.pdf',
    teacherAttachmentUrl: '#',
    status: 'PENDING',
  },
  {
    id: 'asg-2',
    title: 'گزارش‌کار آزمایشگاه: اندازه‌گیری مقاومت مجهول با پل وتستون',
    subjectName: 'فیزیک ۳',
    teacherName: 'مهندس حسینی',
    description: 'محاسبه خطای آزمایش، رسم نمودار شدت جریان برحسب ولتاژ در نرم‌افزار اکسل و نتیجه‌گیری نهایی از داده‌های ثبت شده در جلسه آزمایشگاه روز شنبه.',
    dueDate: '۱۴۰۳/۰۸/۲۴ - ساعت ۱۸:۰۰',
    dueTimestamp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours from now
    maxScore: 20,
    allowLateSubmissions: false,
    teacherAttachmentName: 'Wheatstone_Bridge_Lab_Guide.pdf',
    teacherAttachmentUrl: '#',
    status: 'PENDING',
  },
  {
    id: 'asg-3',
    title: 'حل مسائل تعادل‌های شیمیایی و محاسبات ثابت تعادل K',
    subjectName: 'شیمی ۳',
    teacherName: 'خانم دکتر احمدی',
    description: 'پاسخ تشریحی به ۱۰ تست کنکور سراسری اخیر پیرامون اصل لوشاتلیه و اثر دما و فشار بر سامانه تعادلی.',
    dueDate: '۱۴۰۳/۰۸/۲۰ - ساعت ۲۳:۵۹',
    dueTimestamp: Date.now() - 1000 * 60 * 60 * 48,
    maxScore: 20,
    allowLateSubmissions: true,
    status: 'SUBMITTED',
    submission: {
      id: 'sub-301',
      submittedAt: '۱۴۰۳/۰۸/۱۹ - ساعت ۲۰:۱۵',
      textContent: 'پاسخ‌نامه تشریحی به همراه نمودارهای تعادلی در فایل پیوست بارگذاری گردید.',
      files: [
        { name: 'AmirReza_Chemistry3_Equilibrium.pdf', size: '۲.۴ مگابایت', url: '#' },
      ],
      isLate: false,
    },
  },
  {
    id: 'asg-4',
    title: 'پژوهش و نگارش مقاله: تحلیل مقاطع مخروطی در کیهان‌شناسی و مدارهای بیضوی',
    subjectName: 'هندسه ۳',
    teacherName: 'استاد اکبری',
    description: 'بررسی قوانین کپلر و کاربرد بیضی و هذلولی در پیش‌بینی مسیر ماهواره‌ها و سیارات.',
    dueDate: '۱۴۰۳/۰۸/۱۵ - ساعت ۲۳:۵۹',
    dueTimestamp: Date.now() - 1000 * 60 * 60 * 120,
    maxScore: 20,
    allowLateSubmissions: false,
    status: 'GRADED',
    submission: {
      id: 'sub-401',
      submittedAt: '۱۴۰۳/۰۸/۱۴ - ساعت ۱۶:۳۰',
      textContent: 'مقاله پژوهشی ۵ صفحه‌ای شامل فرمول‌بندی مدارها و شبیه‌سازی هندسی ضمیمه شد.',
      files: [
        { name: 'Conic_Sections_Orbital_Mechanics.pdf', size: '۴.۱ مگابایت', url: '#' },
      ],
      isLate: false,
      score: 19.75,
      qualitativeFeedback: 'بسیار عالی و با دقت بالا نگارش شده است. تسلط شما بر هندسه تحلیلی و ارتباط آن با فیزیک نجومی تحسین‌برانگیز است.',
      gradedAt: '۱۴۰۳/۰۸/۱۷',
    },
  },
  {
    id: 'asg-5',
    title: 'نگارش انشا و تحلیل آرایه‌های ادبی غزل حافظ',
    subjectName: 'فارسی و نگارش ۳',
    teacherName: 'استاد کریمی',
    description: 'شرح و بسط بیت «در ازل پرتو حسنت ز تجلی دم زد / عشق پیدا شد و آتش به همه عالم زد» با تأکید بر آرایه تشخیص و استعاره.',
    dueDate: '۱۴۰۳/۰۸/۱۰ - ساعت ۲۳:۵۹',
    dueTimestamp: Date.now() - 1000 * 60 * 60 * 200,
    maxScore: 20,
    allowLateSubmissions: true,
    status: 'GRADED',
    submission: {
      id: 'sub-501',
      submittedAt: '۱۴۰۳/۰۸/۱۱ - ساعت ۰۲:۱۰',
      textContent: 'متن نگارش یافته با رعایت تمامی اصول نگارشی و سجاوندی ارسال شد.',
      files: [
        { name: 'Hafez_Essay_Analysis.docx', size: '۸۵۰ کیلوبایت', url: '#' },
      ],
      isLate: true,
      score: 18.5,
      qualitativeFeedback: 'قلم شیوا و گیرایی دارید. به علت ارسال پس از موعد مقرر، ۰.۵ نمره کسر شد اما محتوای نگارش در سطح بسیار بالایی قرار دارد.',
      gradedAt: '۱۴۰3/۰۸/۱۲',
    },
  },
];

export default function StudentAssignmentsPage() {
  const user = useAppSelector(selectCurrentUser);
  const [assignments, setAssignments] = useState<StudentAssignmentItem[]>(MOCK_STUDENT_ASSIGNMENTS);
  const [activeTab, setActiveTab] = useState<'PENDING' | 'SUBMITTED' | 'GRADED'>('PENDING');
  const [selectedAssignment, setSelectedAssignment] = useState<StudentAssignmentItem | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Form states for submission modal
  const [textContent, setTextContent] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; size: string; url: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Current timestamp state to satisfy purity rules and update countdowns
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setCurrentTimestamp(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((asg) => asg.status === activeTab);
  }, [assignments, activeTab]);

  const counts = useMemo(() => {
    return {
      pending: assignments.filter((a) => a.status === 'PENDING').length,
      submitted: assignments.filter((a) => a.status === 'SUBMITTED').length,
      graded: assignments.filter((a) => a.status === 'GRADED').length,
    };
  }, [assignments]);

  const formatCountdown = (dueTimestamp: number) => {
    const diff = dueTimestamp - currentTimestamp;
    if (diff <= 0) {
      return { text: 'مهلت تحویل به پایان رسیده است', isExpired: true, isUrgent: true };
    }
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    if (days > 0) {
      return {
        text: `${days} روز و ${remainingHours} ساعت باقی‌مانده`,
        isExpired: false,
        isUrgent: days < 1,
      };
    }
    return {
      text: `${hours} ساعت باقی‌مانده`,
      isExpired: false,
      isUrgent: true,
    };
  };

  const handleOpenSubmitModal = (asg: StudentAssignmentItem) => {
    setSelectedAssignment(asg);
    setTextContent('');
    setUploadedFiles([]);
    setSubmitSuccess(false);
    setIsSubmitModalOpen(true);
  };

  const handleSimulatedFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map((f) => ({
        name: f.name,
        size: `${(f.size / (1024 * 1024)).toFixed(1)} مگابایت`,
        url: URL.createObjectURL(f),
      }));
      setUploadedFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    if (!textContent.trim() && uploadedFiles.length === 0) {
      alert('لطفاً متن پاسخ یا حداقل یک فایل پیوست ارسال فرمایید.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const isLate = Date.now() > selectedAssignment.dueTimestamp;
      const updatedList = assignments.map((item) => {
        if (item.id === selectedAssignment.id) {
          return {
            ...item,
            status: 'SUBMITTED' as const,
            submission: {
              id: `sub-${Date.now()}`,
              submittedAt: new Date().toLocaleDateString('fa-IR') + ' - ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
              textContent,
              files: uploadedFiles.length > 0 ? uploadedFiles : [{ name: 'Homework_Answer_Sheet.pdf', size: '۱.۸ مگابایت', url: '#' }],
              isLate,
            },
          };
        }
        return item;
      });

      setAssignments(updatedList);
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setTimeout(() => {
        setIsSubmitModalOpen(false);
        setActiveTab('SUBMITTED');
      }, 1200);
    }, 900);
  };

  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="میز تکالیف، پروژه‌ها و ارزیابی مستمر"
        pageSubtitle={`مشاهده تکالیف کلاسی، بارگذاری پاسخ و بررسی کارنامه نمرات و بازخوردهای اساتید`}
      >
        {/* Status Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div
            onClick={() => setActiveTab('PENDING')}
            className={`cursor-pointer rounded-2xl border p-5 transition ${
              activeTab === 'PENDING'
                ? 'border-blue-500 bg-blue-50/50 shadow-xs ring-2 ring-blue-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">تکالیف در انتظار انجام</span>
              <div className="rounded-xl bg-blue-100 p-2 text-blue-600">
                <Clock className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-blue-600">{counts.pending}</p>
            <p className="mt-1 text-xs text-slate-500">نیازمند بررسی و ارسال پاسخ</p>
          </div>

          <div
            onClick={() => setActiveTab('SUBMITTED')}
            className={`cursor-pointer rounded-2xl border p-5 transition ${
              activeTab === 'SUBMITTED'
                ? 'border-purple-500 bg-purple-50/50 shadow-xs ring-2 ring-purple-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">تحویل داده شده (در حال تصحیح)</span>
              <div className="rounded-xl bg-purple-100 p-2 text-purple-600">
                <FileCheck className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-purple-600">{counts.submitted}</p>
            <p className="mt-1 text-xs text-slate-500">منتظر ثبت نمره توسط دبیر</p>
          </div>

          <div
            onClick={() => setActiveTab('GRADED')}
            className={`cursor-pointer rounded-2xl border p-5 transition ${
              activeTab === 'GRADED'
                ? 'border-emerald-500 bg-emerald-50/50 shadow-xs ring-2 ring-emerald-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">نمره‌دهی شده و نهایی</span>
              <div className="rounded-xl bg-emerald-100 p-2 text-emerald-600">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-black text-emerald-600">{counts.graded}</p>
            <p className="mt-1 text-xs text-slate-500">همراه با بازخورد کیفی استاد</p>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab('PENDING')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'PENDING'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>در انتظار انجام ({counts.pending})</span>
          </button>
          <button
            onClick={() => setActiveTab('SUBMITTED')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'SUBMITTED'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileCheck className="h-4 w-4" />
            <span>تحویل داده شده ({counts.submitted})</span>
          </button>
          <button
            onClick={() => setActiveTab('GRADED')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'GRADED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>نمره‌دهی شده ({counts.graded})</span>
          </button>
        </div>

        {/* Assignments List */}
        {filteredAssignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white py-16 px-4 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-800">
              هیچ تکلیفی در این بخش یافت نشد
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm">
              تمامی تکالیف مربوط به این وضعیت به اتمام رسیده یا هنوز توسط اساتید تعریف نشده است.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredAssignments.map((asg) => {
              const countdown = formatCountdown(asg.dueTimestamp);

              return (
                <div
                  key={asg.id}
                  className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-xs transition hover:shadow-md ${
                    asg.status === 'GRADED'
                      ? 'border-emerald-200'
                      : asg.status === 'SUBMITTED'
                      ? 'border-purple-200'
                      : countdown.isUrgent
                      ? 'border-amber-300'
                      : 'border-slate-200'
                  }`}
                >
                  <div>
                    {/* Header: Subject & Urgency Badge */}
                    <div className="flex items-center justify-between gap-2 text-xs mb-3">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
                        {asg.subjectName}
                      </span>
                      <span className="text-slate-500 font-medium">
                        دبیر: {asg.teacherName}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-900 leading-snug">
                      {asg.title}
                    </h3>

                    <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {asg.description}
                    </p>

                    {/* Teacher attachment if exists */}
                    {asg.teacherAttachmentName && (
                      <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 text-xs">
                        <div className="flex items-center gap-2 text-slate-700 min-w-0">
                          <Paperclip className="h-4 w-4 text-blue-600 shrink-0" />
                          <span className="truncate font-medium">{asg.teacherAttachmentName}</span>
                        </div>
                        <a
                          href={asg.teacherAttachmentUrl || '#'}
                          className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-bold text-blue-600 border border-slate-200 text-[11px] hover:bg-blue-50"
                        >
                          دانلود فایل
                        </a>
                      </div>
                    )}

                    {/* Due Date & Countdown */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>مهلت تحویل: {asg.dueDate}</span>
                      </div>

                      {asg.status === 'PENDING' && (
                        <div
                          className={`flex items-center gap-1.5 font-bold rounded-lg px-2.5 py-1 ${
                            countdown.isExpired
                              ? 'bg-rose-100 text-rose-700'
                              : countdown.isUrgent
                              ? 'bg-amber-100 text-amber-800 animate-pulse'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>{countdown.text}</span>
                        </div>
                      )}
                    </div>

                    {/* Submission Details (For SUBMITTED or GRADED) */}
                    {asg.submission && (
                      <div className="mt-4 rounded-2xl bg-slate-50/80 p-4 border border-slate-200">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="font-bold text-slate-700 flex items-center gap-1">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ارسال شده در: {asg.submission.submittedAt}
                          </span>
                          {asg.submission.isLate && (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-800 text-[10px]">
                              ارسال با تأخیر
                            </span>
                          )}
                        </div>

                        {asg.submission.textContent && (
                          <p className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200/80 mt-2">
                            {asg.submission.textContent}
                          </p>
                        )}

                        {asg.submission.files.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {asg.submission.files.map((file, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200"
                              >
                                <span className="font-mono text-slate-700 truncate">{file.name}</span>
                                <span className="text-[10px] text-slate-400">{file.size}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Teacher Grading Feedback */}
                        {asg.status === 'GRADED' && asg.submission.score !== undefined && (
                          <div className="mt-3 rounded-xl bg-emerald-50 p-3 border border-emerald-200">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-900">
                                نمره نهایی ثبت شده:
                              </span>
                              <span className="font-mono text-lg font-black text-emerald-700">
                                {asg.submission.score} از {asg.maxScore}
                              </span>
                            </div>
                            {asg.submission.qualitativeFeedback && (
                              <div className="mt-2 pt-2 border-t border-emerald-200/60 text-xs text-emerald-800">
                                <span className="font-bold">بازخورد استاد: </span>
                                <span>{asg.submission.qualitativeFeedback}</span>
                              </div>
                            )}
                            <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                              <Lock className="h-3 w-3" />
                              <span>این نمره نهایی شده و امکان ویرایش فایل وجود ندارد</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      بارم: {asg.maxScore} نمره
                    </span>

                    {asg.status === 'PENDING' && (
                      <button
                        onClick={() => handleOpenSubmitModal(asg)}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
                      >
                        <Upload className="h-4 w-4" />
                        <span>ارسال پاسخ تکلیف</span>
                      </button>
                    )}

                    {asg.status === 'SUBMITTED' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200">
                        <Clock className="h-4 w-4" />
                        در نوبت تصحیح استاد
                      </span>
                    )}

                    {asg.status === 'GRADED' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                        <Award className="h-4 w-4" />
                        ثبت شده در کارنامه مستمر
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SUBMISSION MODAL */}
        {/* ------------------------------------------------------------------ */}
        {isSubmitModalOpen && selectedAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    ارسال پاسخ تکلیف کلاسی
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAssignment.subjectName} | {selectedAssignment.title}
                  </p>
                </div>
                <button
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {submitSuccess ? (
                <div className="py-8 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 animate-bounce">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h4 className="mt-4 text-base font-black text-slate-900">
                    تکلیف شما با موفقیت ارسال شد!
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    پاسخ و فایل‌های ارسالی جهت تصحیح در کارپوشه استاد ثبت گردید.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitAssignment} className="space-y-4">
                  {/* Assignment Quick Details */}
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80 text-xs space-y-1">
                    <p className="text-slate-700 font-semibold leading-relaxed">
                      {selectedAssignment.description}
                    </p>
                    <div className="flex items-center justify-between pt-2 text-slate-500 border-t border-slate-200">
                      <span>مهلت: {selectedAssignment.dueDate}</span>
                      <span>حداکثر نمره: {selectedAssignment.maxScore}</span>
                    </div>
                  </div>

                  {/* Text Content */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      توضیحات متنی یا پاسخ تشریحی:
                    </label>
                    <textarea
                      rows={4}
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="متن پاسخ خود را در اینجا تایپ فرمایید یا نکات مربوط به فایل پیوست را بنویسید..."
                      className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  {/* Multi-File Upload Area */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      بارگذاری فایل‌های پیوست (PDF, Word, تصاویر):
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-6 text-center hover:bg-slate-50 hover:border-blue-400 transition">
                      <Upload className="h-7 w-7 text-slate-400" />
                      <span className="mt-2 text-xs font-bold text-slate-700">
                        کلیک کنید یا فایل‌ها را به اینجا بکشید
                      </span>
                      <span className="mt-1 text-[11px] text-slate-400">
                        حداکثر حجم مجاز: ۲۰ مگابایت (PDF, PNG, JPG, ZIP, DOCX)
                      </span>
                      <input
                        type="file"
                        multiple
                        onChange={handleSimulatedFileUpload}
                        className="hidden"
                      />
                    </label>

                    {/* Uploaded Files List */}
                    {uploadedFiles.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {uploadedFiles.map((file, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-xl bg-blue-50/60 px-3 py-2 border border-blue-200 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                              <span className="font-mono text-slate-800 truncate font-semibold">
                                {file.name}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                ({file.size})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(i)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Late Warning */}
                  {currentTimestamp > selectedAssignment.dueTimestamp && selectedAssignment.allowLateSubmissions && (
                    <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 border border-amber-200 text-xs text-amber-800">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        توجه: مهلت قانونی این تکلیف سپری شده است. ارسال شما با برچسب «تأخیر» ثبت خواهد شد.
                      </span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsSubmitModalOpen(false)}
                      className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                          <span>در حال بارگذاری و ارسال...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>تأیید و ارسال نهایی</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
