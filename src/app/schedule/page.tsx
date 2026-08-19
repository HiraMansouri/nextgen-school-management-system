'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';

export default function ScheduleRedirectPage() {
  const router = useRouter();
  const currentUser = useAppSelector(selectCurrentUser);

  useEffect(() => {
    if (currentUser?.role === 'TEACHER') {
      router.replace('/teacher/schedule');
    } else {
      router.replace('/student/schedule');
    }
  }, [currentUser, router]);

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'TEACHER', 'STUDENT', 'PARENT']}>
      <DashboardLayout>
        <div className="flex items-center justify-center p-12 text-slate-500 text-sm">
          در حال انتقال به برنامه هفتگی...
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
