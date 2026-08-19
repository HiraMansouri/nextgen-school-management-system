/**
 * NextGen School Management Platform - Admin Academic Management Hub
 * Comprehensive workbench for Classrooms, Subjects, Teacher Allocations, and Bulk Enrollments.
 * Powered by Formik, Yup, and RTK Query.
 */

'use client';

import React, { useState } from 'react';
import { useFormik } from 'formik';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  useGetClassroomsQuery,
  useCreateClassroomMutation,
  useDeleteClassroomMutation,
  useGetSubjectsQuery,
  useCreateSubjectMutation,
  useGetTeacherAssignmentsQuery,
  useCreateTeacherAssignmentMutation,
  useDeleteTeacherAssignmentMutation,
  useGetEnrollmentsQuery,
  useBulkEnrollStudentsMutation,
  useGetAvailableStudentsQuery,
  useGetTeachersListQuery,
} from '@/src/store/api/schoolApi';
import {
  classroomCreateSchema,
  subjectCreateSchema,
  teacherAssignmentSchema,
  bulkEnrollmentSchema,
} from '@/src/validations/academicSchemas';
import {
  BookOpen,
  Plus,
  Trash2,
  Users,
  GraduationCap,
  Sparkles,
  School,
  CheckCircle2,
  AlertCircle,
  X,
  UserPlus,
  Layers,
  Clock,
  Search,
} from 'lucide-react';

type TabKey = 'classrooms' | 'subjects' | 'allocations' | 'enrollments';

export default function AdminAcademicsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('classrooms');
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>('cls-1');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showClassroomModal, setShowClassroomModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // RTK Queries
  const { data: classrooms = [], isLoading: classroomsLoading } = useGetClassroomsQuery();
  const { data: subjects = [], isLoading: subjectsLoading } = useGetSubjectsQuery();
  const { data: allocations = [], isLoading: allocationsLoading } = useGetTeacherAssignmentsQuery();
  const { data: enrollments = [], isLoading: enrollmentsLoading } = useGetEnrollmentsQuery({
    classroomId: selectedClassroomId,
  });
  const { data: allStudents = [] } = useGetAvailableStudentsQuery();
  const { data: allTeachers = [] } = useGetTeachersListQuery();

  // Mutations
  const [createClassroom, { isLoading: isCreatingClassroom }] = useCreateClassroomMutation();
  const [deleteClassroom] = useDeleteClassroomMutation();
  const [createSubject, { isLoading: isCreatingSubject }] = useCreateSubjectMutation();
  const [createAllocation, { isLoading: isCreatingAllocation }] = useCreateTeacherAssignmentMutation();
  const [deleteAllocation] = useDeleteTeacherAssignmentMutation();
  const [bulkEnroll, { isLoading: isEnrolling }] = useBulkEnrollStudentsMutation();

  const showNotification = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // 1. Classroom Formik
  const classroomFormik = useFormik({
    initialValues: {
      name: '',
      gradeLevel: 'پایه دوازدهم',
      stream: 'MATHEMATICS' as const,
      academicYear: '۱۴۰۳-۱۴۰۴',
      capacity: 30,
      roomNumber: '',
    },
    validationSchema: classroomCreateSchema,
    onSubmit: async (values, { resetForm }) => {
      try {
        await createClassroom(values).unwrap();
        resetForm();
        setShowClassroomModal(false);
        showNotification('success', `کلاس «${values.name}» با موفقیت افزوده شد.`);
      } catch {
        showNotification('error', 'خطا در ایجاد کلاس جدید.');
      }
    },
  });

  // 2. Subject Formik
  const subjectFormik = useFormik({
    initialValues: {
      name: '',
      code: '',
      credits: 3,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: '',
    },
    validationSchema: subjectCreateSchema,
    onSubmit: async (values, { resetForm }) => {
      try {
        await createSubject(values).unwrap();
        resetForm();
        setShowSubjectModal(false);
        showNotification('success', `عنوان درسی «${values.name}» ثبت شد.`);
      } catch {
        showNotification('error', 'خطا در ثبت عنوان درسی.');
      }
    },
  });

  // 3. Teacher Allocation Formik
  const allocationFormik = useFormik({
    initialValues: {
      teacherId: allTeachers[0]?.id || 'tea-1',
      classroomId: classrooms[0]?.id || 'cls-1',
      subjectId: subjects[0]?.id || 'sub-1',
      weeklyHours: 4,
    },
    validationSchema: teacherAssignmentSchema,
    enableReinitialize: true,
    onSubmit: async (values, { resetForm }) => {
      try {
        await createAllocation(values).unwrap();
        resetForm();
        setShowAllocationModal(false);
        showNotification('success', 'تخصیص دبیر به کلاس با موفقیت انجام شد.');
      } catch {
        showNotification('error', 'خطا در ایجاد تخصیص آموزشی.');
      }
    },
  });

  // 4. Bulk Enrollment Submit
  const handleBulkEnrollSubmit = async () => {
    if (!selectedClassroomId || selectedStudentIds.length === 0) {
      showNotification('error', 'لطفاً کلاس مقصد و حداقل یک دانش‌آموز را انتخاب کنید.');
      return;
    }
    try {
      await bulkEnroll({
        classroomId: selectedClassroomId,
        studentIds: selectedStudentIds,
      }).unwrap();
      setSelectedStudentIds([]);
      setShowEnrollModal(false);
      showNotification('success', `${selectedStudentIds.length} دانش‌آموز با موفقیت در کلاس ثبت‌نام شدند.`);
    } catch {
      showNotification('error', 'خطا در ثبت‌نام گروهی دانش‌آموزان.');
    }
  };

  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedClass = classrooms.find((c) => c.id === selectedClassroomId);

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL']}>
      <DashboardLayout
        pageTitle="مدیریت ساختار آموزشی و دوره‌ها"
        pageSubtitle="پیکربندی کلاس‌های درسی، عناوین آموزشی مصوب، تخصیص دبیران و ثبت‌نام دانش‌آموزان"
      >
        {/* Status Toast */}
        {statusMessage && (
          <div
            className={`mb-6 flex items-center justify-between rounded-2xl p-4 shadow-sm transition animate-in fade-in ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-3">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              )}
              <p className="text-sm font-bold">{statusMessage.text}</p>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="rounded-lg p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tab Navigation Controls */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('classrooms')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === 'classrooms'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <School className="h-4 w-4" />
              <span>کلاس‌های درس ({classrooms.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('subjects')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === 'subjects'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>عناوین درسی ({subjects.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('allocations')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === 'allocations'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>تخصیص دبیران ({allocations.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('enrollments')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === 'enrollments'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>ثبت‌نام دانش‌آموزان</span>
            </button>
          </div>

          {/* Action Button for Active Tab */}
          <div>
            {activeTab === 'classrooms' && (
              <button
                onClick={() => setShowClassroomModal(true)}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
              >
                <Plus className="h-4 w-4" />
                <span>تعریف کلاس جدید</span>
              </button>
            )}
            {activeTab === 'subjects' && (
              <button
                onClick={() => setShowSubjectModal(true)}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
              >
                <Plus className="h-4 w-4" />
                <span>افزودن درس جدید</span>
              </button>
            )}
            {activeTab === 'allocations' && (
              <button
                onClick={() => setShowAllocationModal(true)}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
              >
                <Plus className="h-4 w-4" />
                <span>تخصیص درس به دبیر</span>
              </button>
            )}
            {activeTab === 'enrollments' && (
              <button
                onClick={() => setShowEnrollModal(true)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
              >
                <UserPlus className="h-4 w-4" />
                <span>ثبت‌نام گروهی در کلاس</span>
              </button>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* TAB 1: CLASSROOMS GRID */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === 'classrooms' && (
          <div className="space-y-4">
            {classroomsLoading ? (
              <div className="p-12 text-center text-slate-400 font-medium">در حال بارگذاری کلاس‌ها...</div>
            ) : classrooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <School className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-700">هیچ کلاسی هنوز ثبت نشده است.</p>
                <p className="mt-1 text-xs text-slate-400">با کلیک روی «تعریف کلاس جدید» اولین کلاس را بسازید.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {classrooms.map((cls) => (
                  <div
                    key={cls.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 transition"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          {cls.gradeLevel}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900">{cls.name}</h3>
                      </div>
                      <button
                        onClick={() => deleteClassroom(cls.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="حذف کلاس"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                      <div>
                        <span className="text-slate-400">رشته تحصیلی:</span>{' '}
                        <span className="font-semibold text-slate-800">
                          {cls.stream === 'MATHEMATICS'
                            ? 'ریاضی و فیزیک'
                            : cls.stream === 'EXPERIMENTAL_SCIENCES'
                            ? 'علوم تجربی'
                            : cls.stream === 'HUMANITIES'
                            ? 'ادبیات و انسانی'
                            : 'عمومی'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">شماره اتاق:</span>{' '}
                        <span className="font-semibold text-slate-800">{cls.roomNumber || '---'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">سال تحصیلی:</span>{' '}
                        <span className="font-semibold text-slate-800">{cls.academicYear}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">ظرفیت / ثبت‌نام:</span>{' '}
                        <span className="font-semibold text-blue-600">
                          {cls.enrolledCount} از {cls.capacity} نفر
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all"
                          style={{
                            width: `${cls.capacity > 0 ? Math.min(100, Math.max(0, (cls.enrolledCount / cls.capacity) * 100)) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* TAB 2: SUBJECTS LIST */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === 'subjects' && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">فهرست دروس مصوب و واحدهای تحصیلی</h3>
              <span className="text-xs text-slate-500 font-medium">مجموع: {subjects.length} عنوان درس</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">نام درس</th>
                    <th className="px-4 py-3">کد شناسه</th>
                    <th className="px-4 py-3">پایه تحصیلی</th>
                    <th className="px-4 py-3">تعداد واحد</th>
                    <th className="px-4 py-3">نوع درس</th>
                    <th className="px-4 py-3">توضیحات سرفصل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjects.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-800 flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-blue-600" />
                        <span>{sub.name}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">{sub.code}</td>
                      <td className="px-4 py-3 text-slate-700">{sub.gradeLevel}</td>
                      <td className="px-4 py-3 font-bold text-blue-700">{sub.credits} واحد</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            sub.isOptional
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {sub.isOptional ? 'اختیاری' : 'اجباری / تخصصی'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
                        {sub.description || '---'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* TAB 3: TEACHER ALLOCATIONS */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === 'allocations' && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">جدول تخصیص دبیران به کلاس‌ها و دروس</h3>
              <span className="text-xs text-slate-500 font-medium">مجموع: {allocations.length} تخصیص</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">نام و نام خانوادگی دبیر</th>
                    <th className="px-4 py-3">کلاس آموزشی</th>
                    <th className="px-4 py-3">عنوان درس</th>
                    <th className="px-4 py-3">ساعت تدریس هفتگی</th>
                    <th className="px-4 py-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allocations.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-900 flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-emerald-600" />
                        <span>{item.teacherName}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{item.classroomName}</td>
                      <td className="px-4 py-3 font-bold text-blue-700">{item.subjectName}</td>
                      <td className="px-4 py-3 text-slate-700 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {item.weeklyHours} ساعت در هفته
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => deleteAllocation(item.id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                          title="حذف تخصیص"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* TAB 4: STUDENT ENROLLMENTS DIRECTORY */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === 'enrollments' && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700">انتخاب کلاس جهت نمایش:</label>
                <select
                  value={selectedClassroomId}
                  onChange={(e) => setSelectedClassroomId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-hidden"
                >
                  {classrooms.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.gradeLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs font-semibold text-slate-500">
                دانش‌آموزان ثبت‌نام شده در این کلاس:{' '}
                <span className="font-bold text-blue-600">{enrollments.length} نفر</span>
              </div>
            </div>

            {/* Enrollments Table */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">ردیف</th>
                      <th className="px-4 py-3">نام و نام خانوادگی دانش‌آموز</th>
                      <th className="px-4 py-3">کد دانش‌آموزی</th>
                      <th className="px-4 py-3">کد ملی</th>
                      <th className="px-4 py-3">کلاس تحصیلی</th>
                      <th className="px-4 py-3">تاریخ ثبت‌نام</th>
                      <th className="px-4 py-3">وضعیت پرونده</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-medium">
                          هیچ دانش‌آموزی در این کلاس ثبت‌نام نشده است. از دکمه «ثبت‌نام گروهی در کلاس» استفاده فرمایید.
                        </td>
                      </tr>
                    ) : (
                      enrollments.map((enr, index) => (
                        <tr key={enr.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-4 py-3 text-slate-400 font-mono">{index + 1}</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{enr.studentName}</td>
                          <td className="px-4 py-3 font-mono text-slate-600">{enr.studentCode}</td>
                          <td className="px-4 py-3 font-mono text-slate-600">{enr.nationalCode}</td>
                          <td className="px-4 py-3 text-blue-700 font-semibold">{enr.classroomName}</td>
                          <td className="px-4 py-3 text-slate-500 font-mono">{enr.enrolledAt}</td>
                          <td className="px-4 py-3">
                            <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              اشتغال به تحصیل
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 1: CREATE CLASSROOM */}
        {/* ------------------------------------------------------------------ */}
        {showClassroomModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <School className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">تعریف کلاس درس جدید</h3>
                </div>
                <button
                  onClick={() => setShowClassroomModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={classroomFormik.handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">نام کلاس (با پیشوند یا نام نمادین):</label>
                  <input
                    type="text"
                    name="name"
                    value={classroomFormik.values.name}
                    onChange={classroomFormik.handleChange}
                    onBlur={classroomFormik.handleBlur}
                    placeholder="مثال: کلاس دوازدهم ریاضی ۲ (خیام)"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                  />
                  {classroomFormik.touched.name && classroomFormik.errors.name && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{classroomFormik.errors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">پایه تحصیلی:</label>
                    <select
                      name="gradeLevel"
                      value={classroomFormik.values.gradeLevel}
                      onChange={classroomFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    >
                      <option value="پایه دهم">پایه دهم</option>
                      <option value="پایه یازدهم">پایه یازدهم</option>
                      <option value="پایه دوازدهم">پایه دوازدهم</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">رشته تحصیلی:</label>
                    <select
                      name="stream"
                      value={classroomFormik.values.stream}
                      onChange={classroomFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    >
                      <option value="MATHEMATICS">ریاضی و فیزیک</option>
                      <option value="EXPERIMENTAL_SCIENCES">علوم تجربی</option>
                      <option value="HUMANITIES">ادبیات و علوم انسانی</option>
                      <option value="GENERAL">عمومی</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">سال تحصیلی:</label>
                    <input
                      type="text"
                      name="academicYear"
                      value={classroomFormik.values.academicYear}
                      onChange={classroomFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">ظرفیت (نفر):</label>
                    <input
                      type="number"
                      name="capacity"
                      value={classroomFormik.values.capacity}
                      onChange={classroomFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">شماره اتاق:</label>
                    <input
                      type="text"
                      name="roomNumber"
                      value={classroomFormik.values.roomNumber}
                      onChange={classroomFormik.handleChange}
                      placeholder="مثال: ۱۰۲"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isCreatingClassroom}
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isCreatingClassroom ? 'در حال ذخیره‌سازی...' : 'ثبت و ایجاد کلاس'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClassroomModal(false)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 2: CREATE SUBJECT */}
        {/* ------------------------------------------------------------------ */}
        {showSubjectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <BookOpen className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">تعریف عنوان درسی جدید</h3>
                </div>
                <button
                  onClick={() => setShowSubjectModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={subjectFormik.handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">نام عنوان درس:</label>
                  <input
                    type="text"
                    name="name"
                    value={subjectFormik.values.name}
                    onChange={subjectFormik.handleChange}
                    onBlur={subjectFormik.handleBlur}
                    placeholder="مثال: هندسه تحلیلی و جبر خطی ۳"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                  {subjectFormik.touched.name && subjectFormik.errors.name && (
                    <p className="mt-1 text-[11px] text-rose-600 font-semibold">{subjectFormik.errors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">کد شناسه درس:</label>
                    <input
                      type="text"
                      name="code"
                      value={subjectFormik.values.code}
                      onChange={subjectFormik.handleChange}
                      placeholder="GEO-12"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                    {subjectFormik.touched.code && subjectFormik.errors.code && (
                      <p className="mt-1 text-[11px] text-rose-600 font-semibold">{subjectFormik.errors.code}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">تعداد واحد:</label>
                    <input
                      type="number"
                      name="credits"
                      value={subjectFormik.values.credits}
                      onChange={subjectFormik.handleChange}
                      min="1"
                      max="6"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">پایه تحصیلی:</label>
                    <select
                      name="gradeLevel"
                      value={subjectFormik.values.gradeLevel}
                      onChange={subjectFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      <option value="پایه دهم">پایه دهم</option>
                      <option value="پایه یازدهم">پایه یازدهم</option>
                      <option value="پایه دوازدهم">پایه دوازدهم</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">شرح سرفصل و توضیحات:</label>
                  <textarea
                    name="description"
                    rows={2}
                    value={subjectFormik.values.description}
                    onChange={subjectFormik.handleChange}
                    placeholder="سرفصل‌ها، کتب مرجع یا توضیحات تکمیلی..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isCreatingSubject}
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isCreatingSubject ? 'در حال ثبت...' : 'ثبت درس'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSubjectModal(false)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 3: TEACHER ALLOCATION */}
        {/* ------------------------------------------------------------------ */}
        {showAllocationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-blue-600">
                  <Layers className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">تخصیص درس و کلاس به دبیر</h3>
                </div>
                <button
                  onClick={() => setShowAllocationModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={allocationFormik.handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">انتخاب دبیر / استاد:</label>
                  <select
                    name="teacherId"
                    value={allocationFormik.values.teacherId}
                    onChange={allocationFormik.handleChange}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  >
                    {allTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.teacherProfile?.specialization || 'کادر آموزشی'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">انتخاب کلاس:</label>
                    <select
                      name="classroomId"
                      value={allocationFormik.values.classroomId}
                      onChange={allocationFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">انتخاب عنوان درس:</label>
                    <select
                      name="subjectId"
                      value={allocationFormik.values.subjectId}
                      onChange={allocationFormik.handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-hidden"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.credits} واحد)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">ساعت تدریس هفتگی:</label>
                  <input
                    type="number"
                    name="weeklyHours"
                    value={allocationFormik.values.weeklyHours}
                    onChange={allocationFormik.handleChange}
                    min="1"
                    max="16"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isCreatingAllocation}
                    className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isCreatingAllocation ? 'در حال ثبت تخصیص...' : 'تأیید و ثبت تخصیص'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllocationModal(false)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* MODAL 4: BULK ENROLLMENT WORKBENCH */}
        {/* ------------------------------------------------------------------ */}
        {showEnrollModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-emerald-600">
                  <UserPlus className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-900">ثبت‌نام گروهی دانش‌آموزان در کلاس</h3>
                </div>
                <button
                  onClick={() => setShowEnrollModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4 flex-1 overflow-hidden flex flex-col">
                <div>
                  <label className="block text-xs font-bold text-slate-700">کلاس مقصد جهت ثبت‌نام:</label>
                  <select
                    value={selectedClassroomId}
                    onChange={(e) => setSelectedClassroomId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.gradeLevel} - ظرفیت: {c.capacity} نفر)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="جستجوی نام، کد ملی یا شماره دانش‌آموزی..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Students Selectable List */}
                <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {allStudents
                    .filter(
                      (stu) =>
                        stu.fullName.includes(searchTerm) ||
                        stu.nationalCode.includes(searchTerm) ||
                        (stu.studentProfile?.studentCode && stu.studentProfile.studentCode.includes(searchTerm))
                    )
                    .map((stu) => {
                      const isSelected = selectedStudentIds.includes(stu.id);
                      return (
                        <div
                          key={stu.id}
                          onClick={() => toggleStudentSelection(stu.id)}
                          className={`flex items-center justify-between p-3 cursor-pointer transition ${
                            isSelected ? 'bg-emerald-50/70 text-emerald-900' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="h-4 w-4 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div>
                              <p className="text-xs font-bold text-slate-900">{stu.fullName}</p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                کد ملی: {stu.nationalCode} | شماره دانش‌آموزی:{' '}
                                {stu.studentProfile?.studentCode || '---'}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {stu.studentProfile?.gradeLevelName || 'پایه دوازدهم'}
                          </span>
                        </div>
                      );
                    })}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 font-semibold px-1">
                  <span>تعداد انتخاب شده: {selectedStudentIds.length} دانش‌آموز</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStudentIds(
                        selectedStudentIds.length === allStudents.length
                          ? []
                          : allStudents.map((s) => s.id)
                      )
                    }
                    className="text-emerald-700 hover:underline"
                  >
                    {selectedStudentIds.length === allStudents.length
                      ? 'لغو انتخاب همه'
                      : 'انتخاب همه دانش‌آموزان'}
                  </button>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleBulkEnrollSubmit}
                  disabled={isEnrolling || selectedStudentIds.length === 0}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {isEnrolling ? 'در حال ثبت‌نام...' : `ثبت‌نام ${selectedStudentIds.length} دانش‌آموز در کلاس`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
