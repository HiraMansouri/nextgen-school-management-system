/**
 * NextGen School Management Platform - RTL Master Dashboard Shell
 * Features collapsible sidebar, role-aware navigation items, child switcher (for Parents),
 * live academic year indicator, notification tray, and token-clearing logout flow.
 */

'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/src/store';
import {
  logout,
  selectActiveChild,
  selectCurrentUser,
  setActiveChild,
} from '@/src/store/slices/authSlice';
import { ChildStudentProfile, UserRole } from '@/src/types/auth';
import {
  LayoutDashboard,
  Video,
  MessageSquare,
  FileSpreadsheet,
  CheckSquare,
  Calendar,
  AlertTriangle,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  GraduationCap,
  BookOpen,
  UserCheck,
  Shield,
  School,
  Sparkles,
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  badge?: string;
}

const NAVIGATION_ITEMS: NavItem[] = [
  // Common & Admin
  {
    name: 'داشبورد مدیریت',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL'],
  },
  {
    name: 'مدیریت کاربران و کادر آموزشی',
    href: '/admin/users',
    icon: Users,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL'],
  },
  {
    name: 'کلاس‌ها و دوره‌های تحصیلی',
    href: '/admin/academics',
    icon: BookOpen,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL'],
  },
  {
    name: 'کارنامه و صدور نمرات رسمی',
    href: '/admin/report-cards',
    icon: FileSpreadsheet,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL'],
  },

  // Teacher Items
  {
    name: 'داشبورد استاد',
    href: '/teacher/dashboard',
    icon: LayoutDashboard,
    roles: ['TEACHER'],
  },
  {
    name: 'ثبت حضور و غیاب کلاسی',
    href: '/teacher/attendance',
    icon: CheckSquare,
    roles: ['TEACHER'],
  },
  {
    name: 'تکالیف و ارزیابی تمرینات',
    href: '/teacher/assignments',
    icon: BookOpen,
    roles: ['TEACHER'],
  },
  {
    name: 'دفتر کلاسی و نمرات مستمر',
    href: '/teacher/gradebook',
    icon: FileSpreadsheet,
    roles: ['TEACHER'],
  },
  {
    name: 'دفتر انضباطی و تشویق‌ها',
    href: '/teacher/discipline',
    icon: AlertTriangle,
    roles: ['TEACHER'],
  },
  {
    name: 'برنامه هفتگی تدریس',
    href: '/teacher/schedule',
    icon: Calendar,
    roles: ['TEACHER'],
  },

  // Student Items
  {
    name: 'داشبورد دانش‌آموز',
    href: '/student/dashboard',
    icon: LayoutDashboard,
    roles: ['STUDENT'],
  },
  {
    name: 'برنامه هفتگی درسی',
    href: '/student/schedule',
    icon: Calendar,
    roles: ['STUDENT'],
  },
  {
    name: 'تکالیف و تمرینات جاری',
    href: '/student/assignments',
    icon: BookOpen,
    roles: ['STUDENT'],
  },
  {
    name: 'آزمون‌های آنلاین تستی و تشریحی',
    href: '/student/exams',
    icon: CheckSquare,
    roles: ['STUDENT'],
  },
  {
    name: 'آزمایشگاه تعاملی STEM',
    href: '/student/virtual-lab',
    icon: Sparkles,
    roles: ['STUDENT'],
    badge: 'تعاملی',
  },
  {
    name: 'کارنامه و نمرات من',
    href: '/student/report-card',
    icon: FileSpreadsheet,
    roles: ['STUDENT'],
  },

  // Parent Items
  {
    name: 'داشبورد اولیا',
    href: '/parent/dashboard',
    icon: LayoutDashboard,
    roles: ['PARENT'],
  },
  {
    name: 'پایش و گزارش تحصیلی فرزند',
    href: '/parent/overview',
    icon: GraduationCap,
    roles: ['PARENT'],
  },
  {
    name: 'پیگیری حضور و انضباط',
    href: '/parent/discipline',
    icon: CheckSquare,
    roles: ['PARENT'],
  },

  // Shared Features
  {
    name: 'کلاس‌های آنلاین تصویری (LiveKit)',
    href: '/online-classes',
    icon: Video,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'],
    badge: 'زنده',
  },
  {
    name: 'پیام‌رسان و کانال‌های کلاسی',
    href: '/chat',
    icon: MessageSquare,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'],
  },
  {
    name: 'تنظیمات حساب کاربری',
    href: '/settings',
    icon: Settings,
    roles: ['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'],
  },
];

const ROLE_PERSIAN_LABELS: Record<UserRole, { label: string; color: string }> = {
  SUPER_ADMIN: { label: 'مدیر کل سامانه', color: 'bg-purple-100 text-purple-700 ring-purple-600/20' },
  ADMIN: { label: 'مدیر مدرسه', color: 'bg-blue-100 text-blue-700 ring-blue-600/20' },
  VICE_PRINCIPAL: { label: 'معاون مدرسه', color: 'bg-indigo-100 text-indigo-700 ring-indigo-600/20' },
  TEACHER: { label: 'دبیر / استاد', color: 'bg-emerald-100 text-emerald-700 ring-emerald-600/20' },
  STUDENT: { label: 'دانش‌آموز', color: 'bg-sky-100 text-sky-700 ring-sky-600/20' },
  PARENT: { label: 'ولی دانش‌آموز', color: 'bg-amber-100 text-amber-700 ring-amber-600/20' },
};

interface DashboardLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  pageSubtitle?: string;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  pageTitle,
  pageSubtitle,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const user = useAppSelector(selectCurrentUser);
  const activeChild = useAppSelector(selectActiveChild);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const userRole = user?.role || 'STUDENT';
  const roleMeta = ROLE_PERSIAN_LABELS[userRole] || {
    label: userRole,
    color: 'bg-slate-100 text-slate-700',
  };

  // Filter navigation links matching current user role
  const filteredNavItems = useMemo(() => {
    return NAVIGATION_ITEMS.filter((item) =>
      item.roles.includes(userRole) || userRole === 'SUPER_ADMIN'
    );
  }, [userRole]);

  const handleLogout = () => {
    dispatch(logout());
    router.push('/login');
  };

  const handleChildSelect = (child: ChildStudentProfile) => {
    dispatch(setActiveChild(child));
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900" dir="rtl">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SIDEBAR (Desktop & Mobile Slide-over) */}
      {/* -------------------------------------------------------------------- */}
      <aside
        className={`fixed top-0 right-0 z-50 flex h-full w-72 flex-col border-l border-slate-200 bg-white transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
              <School className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">
                سامانه هوشمند نیکان
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                مدیریت جامع مدارس هوشمند
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Parent Role: Student Switcher */}
        {userRole === 'PARENT' && user?.children && user.children.length > 0 && (
          <div className="border-b border-slate-100 bg-amber-50/50 p-4">
            <label className="mb-1.5 block text-xs font-bold text-amber-800">
              انتخاب دانش‌آموز (فرزند):
            </label>
            <div className="space-y-1.5">
              {user.children.map((child) => {
                const isSelected = activeChild?.id === child.id;
                return (
                  <button
                    key={child.id}
                    onClick={() => handleChildSelect(child)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-amber-100/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      <span>{child.fullName}</span>
                    </div>
                    {child.gradeLevelName && (
                      <span
                        className={`text-[10px] ${
                          isSelected ? 'text-amber-100' : 'text-slate-400'
                        }`}
                      >
                        {child.gradeLevelName}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Nav Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 custom-scrollbar">
          <div className="px-3 pb-2 text-[11px] font-bold text-slate-400">
            منوی کاربری ({roleMeta.label})
          </div>
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-600'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-100 text-emerald-700 animate-pulse'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* User Card & Logout in Footer */}
        <div className="border-t border-slate-100 p-3 bg-slate-50/50">
          <div className="flex items-center justify-between rounded-xl bg-white p-2.5 border border-slate-200/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {user?.fullName?.charAt(0) || 'ک'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-800">
                  {user?.fullName || 'کاربر گرامی'}
                </p>
                <span
                  className={`inline-block truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${roleMeta.color}`}
                >
                  {roleMeta.label}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowLogoutConfirm(true)}
              title="خروج از سامانه"
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* -------------------------------------------------------------------- */}
      {/* MAIN CONTENT AREA */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex flex-1 flex-col lg:mr-72 min-h-screen">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>

            {/* Academic Year Banner */}
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              <span>سال تحصیلی ۱۴۰۴-۱۴۰۳</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500">نیمسال اول</span>
            </div>
          </div>

          {/* Top Actions: Notifications, Profile, Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notification Bell */}
            <button
              className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              title="اعلان‌ها"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 left-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
              </span>
            </button>

            {/* Quick Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 rounded-xl p-1.5 text-right hover:bg-slate-100 transition"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-xs">
                  {user?.fullName?.charAt(0) || 'ک'}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {user?.fullName || 'کاربر سامانه'}
                  </p>
                  <p className="text-[10px] text-slate-500">{roleMeta.label}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <div
                  className="absolute left-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100"
                  onClick={() => setUserDropdownOpen(false)}
                >
                  <div className="border-b border-slate-100 p-2.5">
                    <p className="text-xs font-bold text-slate-800">{user?.fullName}</p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      کد ملی: {user?.nationalCode}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/settings/profile"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Shield className="h-4 w-4 text-slate-400" />
                      <span>پروفایل و امنیت</span>
                    </Link>
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => setShowLogoutConfirm(true)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>خروج از حساب کاربری</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Page Header (if provided) */}
        {(pageTitle || pageSubtitle) && (
          <div className="border-b border-slate-200/80 bg-white px-4 py-5 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              {pageTitle && (
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {pageTitle}
                </h1>
              )}
              {pageSubtitle && (
                <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* LOGOUT CONFIRMATION MODAL */}
      {/* -------------------------------------------------------------------- */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
              <LogOut className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              آیا از خروج اطمینان دارید؟
            </h3>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              با خروج از سامانه، نشست فعال شما منقضی شده و برای دسترسی مجدد باید اطلاعات کاربری خود را وارد کنید.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                onClick={handleLogout}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition"
              >
                تأیید و خروج
              </button>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;
