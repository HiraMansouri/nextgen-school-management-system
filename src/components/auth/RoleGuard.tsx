/**
 * NextGen School Management Platform - Client-Side RBAC RoleGuard
 * Enforces role boundaries on routes and components, offering an accessible
 * Persian 403 Access Denied UI and seamless redirect resolution.
 */

'use client';

import React, { useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser, selectIsAuthenticated } from '@/src/store/slices/authSlice';
import { UserRole } from '@/src/types/auth';
import { ShieldAlert, ArrowRight, Home, Lock } from 'lucide-react';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  fallback?: React.ReactNode;
}

const emptySubscribe = () => () => {};

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  fallback,
}) => {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Show loading skeleton before client hydration completes
  if (!isHydrated) {
    return (
      <div className="flex min-h-[400px] w-full items-center justify-center p-8" dir="rtl">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <span className="text-sm font-medium text-slate-500">در حال اعتبارسنجی سطح دسترسی...</span>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="flex min-h-[400px] w-full flex-col items-center justify-center p-8 text-center" dir="rtl">
        <div className="mb-4 rounded-2xl bg-amber-50 p-4 text-amber-600 ring-1 ring-amber-200">
          <Lock className="h-10 w-10" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">نیاز به ورود به سیستم</h3>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          برای دسترسی به این بخش، ابتدا باید با حساب کاربری مجاز خود وارد سامانه شوید.
        </p>
        <button
          onClick={() => router.push('/login')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          <span>ورود به سامانه</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // Role check
  const isSuperAdmin = user.role === 'SUPER_ADMIN';
  const hasRequiredRole = allowedRoles.includes(user.role) || isSuperAdmin;

  if (!hasRequiredRole) {
    if (fallback) {
      return <>{fallback}</>;
    }

    const getDashboardPath = (role: UserRole): string => {
      switch (role) {
        case 'SUPER_ADMIN':
        case 'ADMIN':
          return '/admin/dashboard';
        case 'TEACHER':
          return '/teacher/dashboard';
        case 'STUDENT':
          return '/student/dashboard';
        case 'PARENT':
          return '/parent/dashboard';
        default:
          return '/login';
      }
    };

    return (
      <div className="flex min-h-[450px] w-full flex-col items-center justify-center p-8 text-center" dir="rtl">
        <div className="mb-4 rounded-2xl bg-rose-50 p-4 text-rose-600 ring-1 ring-rose-200">
          <ShieldAlert className="h-12 w-12" />
        </div>
        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
          خطای عدم دسترسی ۴۰۳
        </span>
        <h2 className="mt-3 text-xl font-bold text-slate-900">عدم دسترسی به این بخش</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          نقش کاربری فعلی شما (<span className="font-bold text-slate-800">{user.role}</span>)
          مجوز مشاهده این محتوا یا انجام این عملیات را در سامانه مدرسه ندارد.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => router.push(getDashboardPath(user.role))}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            <Home className="h-4 w-4" />
            <span>بازگشت به داشبورد من</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default RoleGuard;
