/**
 * NextGen School Management Platform - Administrative User Management Workbench
 * Comprehensive CRUD for:
 * - Principal (مدیر مدرسه - Enforces 1 active principal rule)
 * - Vice Principals (معاونان مدرسه - Supports n deputies with full operational parity)
 * - Teachers (اساتید و دبیران - Course/Classroom assignments & specialties)
 * - Students (دانش‌آموزان - Code, Grade, Major, Classroom allocation)
 * - Parents (اولیای دانش‌آموزان - Linked dynamically to specific student records with relationship types)
 */

'use client';

import React, { useState, useMemo } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { UserRole, ManagedUser } from '@/src/types/auth';
import { normalizePersianDigits, validateIranianNationalCode } from '@/src/validations/authSchema';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Search,
  Filter,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Edit,
  Trash2,
  KeyRound,
  Link as LinkIcon,
  AlertTriangle,
  Sparkles,
  Phone,
  CreditCard,
  Mail,
  BookOpen,
  ChevronDown,
  X,
  Save,
  Check,
  ArrowRight,
  Shield,
  Layers,
} from 'lucide-react';

// Pre-seeded comprehensive Iranian school user roster
const INITIAL_USERS: ManagedUser[] = [
  // 1. Single Active Principal (مدیر مدرسه)
  {
    id: 'usr-admin-1',
    nationalCode: '0012345679',
    phoneNumber: '09121111111',
    fullName: 'مهندس امیرحسین رضایی',
    email: 'principal@school.ir',
    role: 'ADMIN',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۰۱',
    lastLoginAt: 'امروز ۰۸:۱۵',
  },
  // 2. Vice Principals (معاونان مدرسه)
  {
    id: 'usr-vp-1',
    nationalCode: '0056789012',
    phoneNumber: '09122222222',
    fullName: 'استاد مسعود کاظمی',
    email: 'm.kazemi@school.ir',
    role: 'VICE_PRINCIPAL',
    vicePrincipalType: 'EDUCATIONAL',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۱۰',
    lastLoginAt: 'امروز ۰۹:۳۰',
  },
  {
    id: 'usr-vp-2',
    nationalCode: '0067890123',
    phoneNumber: '09123333333',
    fullName: 'حاج بهمن مرادی',
    email: 'b.moradi@school.ir',
    role: 'VICE_PRINCIPAL',
    vicePrincipalType: 'DISCIPLINARY',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۱۵',
    lastLoginAt: 'دیروز ۱۱:۲۰',
  },
  {
    id: 'usr-vp-3',
    nationalCode: '0078901234',
    phoneNumber: '09124444444',
    fullName: 'مهندس سینا بیات',
    email: 's.bayat@school.ir',
    role: 'VICE_PRINCIPAL',
    vicePrincipalType: 'EXECUTIVE',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۲۰',
    lastLoginAt: 'امروز ۱۰:۰۵',
  },
  // 3. Teachers (اساتید و دبیران)
  {
    id: 'usr-tch-1',
    nationalCode: '0023456787',
    phoneNumber: '09125555555',
    fullName: 'دکتر محمدرضا محمدی',
    email: 'dr.mohammadi@school.ir',
    role: 'TEACHER',
    teacherSpecialization: 'فیزیک ۳ و آزمایشگاه فیزیک',
    teacherDegree: 'دکتری فیزیک بنیادی',
    isActive: true,
    createdAt: '۱۴۰۲/۰۷/۰۱',
    lastLoginAt: 'امروز ۰۸:۴۵',
  },
  {
    id: 'usr-tch-2',
    nationalCode: '0034567812',
    phoneNumber: '09126666666',
    fullName: 'مهندس علیرضا حسینی',
    email: 'a.hosseini@school.ir',
    role: 'TEACHER',
    teacherSpecialization: 'حسابان ۲ و هندسه تحلیلی',
    teacherDegree: 'کارشناسی ارشد ریاضی کاربردی',
    isActive: true,
    createdAt: '۱۴۰۲/۰۷/۰۱',
    lastLoginAt: 'دیروز ۱۶:۱۰',
  },
  {
    id: 'usr-tch-3',
    nationalCode: '0045678923',
    phoneNumber: '09127777777',
    fullName: 'دکتر سارا کریمی',
    email: 's.karimi@school.ir',
    role: 'TEACHER',
    teacherSpecialization: 'شیمی ۳ و آزمایشگاه شیمی',
    teacherDegree: 'دکتری شیمی آلی',
    isActive: true,
    createdAt: '۱۴۰۲/۰۷/۰۱',
    lastLoginAt: 'امروز ۱۱:۰۰',
  },
  // 4. Students (دانش‌آموزان)
  {
    id: 'usr-std-1',
    nationalCode: '0034567895',
    phoneNumber: '09351111111',
    fullName: 'امیرحسین احمدی',
    studentCode: 'STD-1403-101',
    role: 'STUDENT',
    gradeLevel: 'پایه دوازدهم',
    major: 'ریاضی و فیزیک',
    classroomName: 'کلاس ۱۲/۱ ریاضی',
    classroomId: 'cls-1',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۲۵',
    lastLoginAt: 'امروز ۰۷:۵۵',
  },
  {
    id: 'usr-std-2',
    nationalCode: '0012345678',
    phoneNumber: '09352222222',
    fullName: 'امیررضا محمدی',
    studentCode: 'STD-1403-102',
    role: 'STUDENT',
    gradeLevel: 'پایه دوازدهم',
    major: 'ریاضی و فیزیک',
    classroomName: 'کلاس ۱۲/۱ ریاضی',
    classroomId: 'cls-1',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۲۵',
    lastLoginAt: 'امروز ۰۸:۱۰',
  },
  {
    id: 'usr-std-3',
    nationalCode: '0023456789',
    phoneNumber: '09353333333',
    fullName: 'سارا محمدی',
    studentCode: 'STD-1403-201',
    role: 'STUDENT',
    gradeLevel: 'پایه نهم',
    major: 'عمومی متوسطه اول',
    classroomName: 'کلاس ۹/۲ متوسطه اول',
    classroomId: 'cls-3',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۲۵',
    lastLoginAt: 'دیروز ۱۸:۳۰',
  },
  {
    id: 'usr-std-4',
    nationalCode: '0089012345',
    phoneNumber: '09354444444',
    fullName: 'رضا اکبری',
    studentCode: 'STD-1403-103',
    role: 'STUDENT',
    gradeLevel: 'پایه دوازدهم',
    major: 'علوم تجربی',
    classroomName: 'کلاس ۱۲/۲ تجربی',
    classroomId: 'cls-2',
    isActive: true,
    createdAt: '۱۴۰۲/۰۶/۲۵',
    lastLoginAt: 'امروز ۰۹:۴۰',
  },
  // 5. Parents (اولیای متصل به دانش‌آموزان)
  {
    id: 'usr-prn-1',
    nationalCode: '0045678901',
    phoneNumber: '09128888888',
    fullName: 'سید علی حسینی',
    email: 'ali.hosseini@gmail.com',
    role: 'PARENT',
    isActive: true,
    createdAt: '۱۴۰۲/۰۷/۰۵',
    lastLoginAt: 'امروز ۰۸:۳۰',
    linkedStudents: [
      {
        id: 'usr-std-1',
        fullName: 'امیرحسین احمدی',
        studentCode: 'STD-1403-101',
        classroomName: 'کلاس ۱۲/۱ ریاضی',
        relationshipType: 'FATHER',
      },
    ],
  },
  {
    id: 'usr-prn-2',
    nationalCode: '0098765432',
    phoneNumber: '09129999999',
    fullName: 'دکتر محسن محمدی',
    email: 'm.mohammadi.parent@gmail.com',
    role: 'PARENT',
    isActive: true,
    createdAt: '۱۴۰۲/۰۷/۰۵',
    lastLoginAt: 'امروز ۰۹:۱۵',
    linkedStudents: [
      {
        id: 'usr-std-2',
        fullName: 'امیررضا محمدی',
        studentCode: 'STD-1403-102',
        classroomName: 'کلاس ۱۲/۱ ریاضی',
        relationshipType: 'FATHER',
      },
      {
        id: 'usr-std-3',
        fullName: 'سارا محمدی',
        studentCode: 'STD-1403-201',
        classroomName: 'کلاس ۹/۲ متوسطه اول',
        relationshipType: 'FATHER',
      },
    ],
  },
];

const AVAILABLE_CLASSROOMS = [
  { id: 'cls-1', name: 'کلاس ۱۲/۱ ریاضی (پایه دوازدهم)', grade: 'پایه دوازدهم', major: 'ریاضی و فیزیک' },
  { id: 'cls-2', name: 'کلاس ۱۲/۲ تجربی (پایه دوازدهم)', grade: 'پایه دوازدهم', major: 'علوم تجربی' },
  { id: 'cls-3', name: 'کلاس ۹/۲ متوسطه اول (پایه نهم)', grade: 'پایه نهم', major: 'عمومی' },
  { id: 'cls-4', name: 'کلاس ۱۰/۱ ریاضی (پایه دهم)', grade: 'پایه دهم', major: 'ریاضی و فیزیک' },
];

export default function AdminUsersManagementPage() {
  const [users, setUsers] = useState<ManagedUser[]>(INITIAL_USERS);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<ManagedUser | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<ManagedUser | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Form State for Add / Edit
  const [formRole, setFormRole] = useState<UserRole>('STUDENT');
  const [formFullName, setFormFullName] = useState('');
  const [formNationalCode, setFormNationalCode] = useState('');
  const [formPhoneNumber, setFormPhoneNumber] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Role specific form states
  const [formViceType, setFormViceType] = useState<'EDUCATIONAL' | 'DISCIPLINARY' | 'EXECUTIVE'>('EDUCATIONAL');
  const [formTeacherSpecialization, setFormTeacherSpecialization] = useState('');
  const [formTeacherDegree, setFormTeacherDegree] = useState('کارشناسی ارشد');
  const [formStudentCode, setFormStudentCode] = useState('');
  const [formClassroomId, setFormClassroomId] = useState('cls-1');
  const [formMajor, setFormMajor] = useState('ریاضی و فیزیک');

  // Parent student linking state
  const [formLinkedStudentIds, setFormLinkedStudentIds] = useState<{ studentId: string; relation: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN' }[]>([]);

  const showNotification = (type: 'success' | 'error' | 'warning', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4500);
  };

  // Active Principal count constraint
  const activePrincipal = users.find((u) => u.role === 'ADMIN' && u.isActive);
  const principalCount = users.filter((u) => u.role === 'ADMIN').length;
  const vicePrincipalCount = users.filter((u) => u.role === 'VICE_PRINCIPAL').length;
  const teacherCount = users.filter((u) => u.role === 'TEACHER').length;
  const studentCount = users.filter((u) => u.role === 'STUDENT').length;
  const parentCount = users.filter((u) => u.role === 'PARENT').length;

  // Available students list for parent linking dropdown
  const allStudents = useMemo(() => users.filter((u) => u.role === 'STUDENT'), [users]);

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = selectedRoleFilter === 'ALL' || u.role === selectedRoleFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.isActive) ||
        (statusFilter === 'INACTIVE' && !u.isActive);

      const q = normalizePersianDigits(searchQuery.trim().toLowerCase());
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.nationalCode.includes(q) ||
        u.phoneNumber.includes(q) ||
        (u.studentCode && u.studentCode.toLowerCase().includes(q)) ||
        (u.teacherSpecialization && u.teacherSpecialization.toLowerCase().includes(q));

      return matchesRole && matchesStatus && matchesSearch;
    });
  }, [users, selectedRoleFilter, statusFilter, searchQuery]);

  // Reset Add Form
  const resetForm = () => {
    setFormRole('STUDENT');
    setFormFullName('');
    setFormNationalCode('');
    setFormPhoneNumber('');
    setFormEmail('');
    setFormIsActive(true);
    setFormViceType('EDUCATIONAL');
    setFormTeacherSpecialization('');
    setFormTeacherDegree('کارشناسی ارشد');
    setFormStudentCode('');
    setFormClassroomId('cls-1');
    setFormMajor('ریاضی و فیزیک');
    setFormLinkedStudentIds([]);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (user: ManagedUser) => {
    setEditingUser(user);
    setFormRole(user.role);
    setFormFullName(user.fullName);
    setFormNationalCode(user.nationalCode);
    setFormPhoneNumber(user.phoneNumber);
    setFormEmail(user.email || '');
    setFormIsActive(user.isActive);

    if (user.role === 'VICE_PRINCIPAL') {
      setFormViceType(user.vicePrincipalType || 'EDUCATIONAL');
    }
    if (user.role === 'TEACHER') {
      setFormTeacherSpecialization(user.teacherSpecialization || '');
      setFormTeacherDegree(user.teacherDegree || 'کارشناسی ارشد');
    }
    if (user.role === 'STUDENT') {
      setFormStudentCode(user.studentCode || '');
      setFormClassroomId(user.classroomId || 'cls-1');
      setFormMajor(user.major || 'ریاضی و فیزیک');
    }
    if (user.role === 'PARENT') {
      setFormLinkedStudentIds(
        (user.linkedStudents || []).map((ls) => ({
          studentId: ls.id,
          relation: ls.relationshipType,
        }))
      );
    }
  };

  // Toggle Linked Student for Parent Form
  const handleToggleLinkedStudent = (studentId: string) => {
    setFormLinkedStudentIds((prev) => {
      const exists = prev.find((item) => item.studentId === studentId);
      if (exists) {
        return prev.filter((item) => item.studentId !== studentId);
      } else {
        return [...prev, { studentId, relation: 'FATHER' }];
      }
    });
  };

  const handleChangeStudentRelation = (studentId: string, relation: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN') => {
    setFormLinkedStudentIds((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, relation } : item))
    );
  };

  // Submit Create or Edit User
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanNationalCode = normalizePersianDigits(formNationalCode.trim());
    const cleanPhone = normalizePersianDigits(formPhoneNumber.trim());

    if (!formFullName.trim()) {
      showNotification('error', 'نام و نام خانوادگی الزامی است.');
      return;
    }

    if (cleanNationalCode.length !== 10) {
      showNotification('error', 'کد ملی باید دقیقاً ۱۰ رقم باشد.');
      return;
    }

    // Check duplicate national code (excluding self in edit mode)
    const duplicate = users.find(
      (u) => u.nationalCode === cleanNationalCode && (!editingUser || u.id !== editingUser.id)
    );
    if (duplicate) {
      showNotification('error', 'کاربری با این کد ملی قبلاً در سامانه ثبت شده است.');
      return;
    }

    // Enforce Single Active Principal Rule:
    if (formRole === 'ADMIN' && formIsActive) {
      const otherActivePrincipal = users.find(
        (u) => u.role === 'ADMIN' && u.isActive && (!editingUser || u.id !== editingUser.id)
      );
      if (otherActivePrincipal) {
        showNotification(
          'warning',
          `توجه: مدیر فعلی (${otherActivePrincipal.fullName}) با انتصاب مدیر جدید جایگزین شد یا می‌توانید نقش معاون مدرسه را انتخاب کنید.`
        );
      }
    }

    // Build Classroom info
    const selectedClass = AVAILABLE_CLASSROOMS.find((c) => c.id === formClassroomId);

    // Build Linked students info for parents
    const linkedStudentsData =
      formRole === 'PARENT'
        ? formLinkedStudentIds.map((link) => {
            const std = allStudents.find((s) => s.id === link.studentId);
            return {
              id: link.studentId,
              fullName: std?.fullName || 'دانش‌آموز',
              studentCode: std?.studentCode || '---',
              classroomName: std?.classroomName || 'کلاس تخصیص نیافته',
              relationshipType: link.relation,
            };
          })
        : undefined;

    if (editingUser) {
      // Update Existing User
      setUsers((prev) =>
        prev.map((u) => {
          // If setting this user as active ADMIN, make sure no other user is active ADMIN
          if (formRole === 'ADMIN' && formIsActive && u.id !== editingUser.id && u.role === 'ADMIN') {
            return { ...u, isActive: false };
          }
          if (u.id === editingUser.id) {
            return {
              ...u,
              fullName: formFullName.trim(),
              nationalCode: cleanNationalCode,
              phoneNumber: cleanPhone,
              email: formEmail.trim() || undefined,
              role: formRole,
              isActive: formIsActive,
              vicePrincipalType: formRole === 'VICE_PRINCIPAL' ? formViceType : undefined,
              teacherSpecialization: formRole === 'TEACHER' ? formTeacherSpecialization.trim() : undefined,
              teacherDegree: formRole === 'TEACHER' ? formTeacherDegree : undefined,
              studentCode: formRole === 'STUDENT' ? (formStudentCode.trim() || `STD-${Date.now().toString().slice(-4)}`) : undefined,
              classroomName: formRole === 'STUDENT' ? selectedClass?.name : undefined,
              classroomId: formRole === 'STUDENT' ? formClassroomId : undefined,
              gradeLevel: formRole === 'STUDENT' ? selectedClass?.grade : undefined,
              major: formRole === 'STUDENT' ? formMajor : undefined,
              linkedStudents: linkedStudentsData,
            };
          }
          return u;
        })
      );
      showNotification('success', `اطلاعات کاربر «${formFullName}» با موفقیت به‌روزرسانی شد.`);
      setEditingUser(null);
    } else {
      // Create New User
      const newUserId = `usr-${Date.now()}`;
      const newUser: ManagedUser = {
        id: newUserId,
        fullName: formFullName.trim(),
        nationalCode: cleanNationalCode,
        phoneNumber: cleanPhone,
        email: formEmail.trim() || undefined,
        role: formRole,
        isActive: formIsActive,
        createdAt: '۱۴۰۳/۰۶/۰۱',
        vicePrincipalType: formRole === 'VICE_PRINCIPAL' ? formViceType : undefined,
        teacherSpecialization: formRole === 'TEACHER' ? formTeacherSpecialization.trim() : undefined,
        teacherDegree: formRole === 'TEACHER' ? formTeacherDegree : undefined,
        studentCode: formRole === 'STUDENT' ? (formStudentCode.trim() || `STD-1403-${Math.floor(100 + Math.random() * 900)}`) : undefined,
        classroomName: formRole === 'STUDENT' ? selectedClass?.name : undefined,
        classroomId: formRole === 'STUDENT' ? formClassroomId : undefined,
        gradeLevel: formRole === 'STUDENT' ? selectedClass?.grade : undefined,
        major: formRole === 'STUDENT' ? formMajor : undefined,
        linkedStudents: linkedStudentsData,
      };

      setUsers((prev) => {
        // If adding an active ADMIN, demote or deactivate prior active ADMIN
        if (formRole === 'ADMIN' && formIsActive) {
          return [newUser, ...prev.map((u) => (u.role === 'ADMIN' ? { ...u, isActive: false } : u))];
        }
        return [newUser, ...prev];
      });

      showNotification('success', `کاربر جدید «${formFullName}» با نقش ${getRoleLabel(formRole)} با موفقیت افزوده شد.`);
      setIsAddModalOpen(false);
    }
  };

  // Delete User Confirmation
  const handleConfirmDelete = () => {
    if (!deletingUser) return;
    if (deletingUser.role === 'ADMIN' && users.filter((u) => u.role === 'ADMIN').length === 1) {
      showNotification('error', 'امکان حذف تنها مدیر فعال مدرسه وجود ندارد. ابتدا مدیر دیگری منصوب فرمایید.');
      setDeletingUser(null);
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
    showNotification('success', `کاربر «${deletingUser.fullName}» از سامانه حذف گردید.`);
    setDeletingUser(null);
  };

  // Toggle Active Status
  const handleToggleStatus = (user: ManagedUser) => {
    if (user.role === 'ADMIN' && user.isActive && users.filter((u) => u.role === 'ADMIN' && u.isActive).length === 1) {
      showNotification('error', 'سیستم باید حداقل یک مدیر مدرسه فعال داشته باشد.');
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, isActive: !u.isActive } : u))
    );
    showNotification('success', `وضعیت حساب «${user.fullName}» به ${user.isActive ? 'غیرفعال' : 'فعال'} تغییر یافت.`);
  };

  // Reset Password
  const handleConfirmResetPassword = () => {
    if (!resetPasswordUser) return;
    showNotification(
      'success',
      `گذرواژه موقت به شماره همراه ${resetPasswordUser.phoneNumber} کاربر «${resetPasswordUser.fullName}» پیامک گردید.`
    );
    setResetPasswordUser(null);
  };

  function getRoleLabel(role: UserRole) {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'مدیر کل سامانه';
      case 'ADMIN':
        return 'مدیر مدرسه (Principal)';
      case 'VICE_PRINCIPAL':
        return 'معاون مدرسه (Deputy)';
      case 'TEACHER':
        return 'دبیر / استاد';
      case 'STUDENT':
        return 'دانش‌آموز';
      case 'PARENT':
        return 'ولی دانش‌آموز';
      default:
        return role;
    }
  }

  function getRoleBadgeColor(role: UserRole) {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'ADMIN':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'VICE_PRINCIPAL':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'TEACHER':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'STUDENT':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'PARENT':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  }

  function getViceTypeName(type?: 'EDUCATIONAL' | 'DISCIPLINARY' | 'EXECUTIVE') {
    switch (type) {
      case 'EDUCATIONAL':
        return 'معاون آموزشی';
      case 'DISCIPLINARY':
        return 'معاون انضباطی و پرورشی';
      case 'EXECUTIVE':
        return 'معاون اجرایی و فناوری';
      default:
        return 'معاونت مدرسه';
    }
  }

  return (
    <RoleGuard allowedRoles={['ADMIN', 'SUPER_ADMIN', 'VICE_PRINCIPAL']}>
      <DashboardLayout
        pageTitle="میز کار مدیریت کاربران، اساتید، معاونان و اولیا"
        pageSubtitle="سامانه جامع تعریف مدیر مدرسه (تک‌مدیر)، معاونان (نامحدود)، کادر آموزشی، دانش‌آموزان و پیوند اولیا به پرونده فرزندان"
      >
        {/* Notification Alert */}
        {notification && (
          <div
            className={`mb-6 flex items-center justify-between rounded-2xl p-4 shadow-sm animate-in fade-in transition ${
              notification.type === 'success'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : notification.type === 'warning'
                ? 'border border-amber-200 bg-amber-50 text-amber-800'
                : 'border border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-3">
              {notification.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
              {notification.type === 'warning' && <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />}
              {notification.type === 'error' && <XCircle className="h-5 w-5 text-rose-600 shrink-0" />}
              <p className="text-sm font-bold">{notification.text}</p>
            </div>
            <button onClick={() => setNotification(null)} className="rounded-lg p-1 hover:bg-black/5">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* TOP STATS CARDS & PRINCIPAL POLICY BANNER */}
        {/* ------------------------------------------------------------------ */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {/* Principal Policy Card */}
          <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-900">مدیر مدرسه</span>
              <div className="rounded-xl bg-blue-600 text-white p-1.5 shadow-xs">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-black text-blue-950 mt-2">
              {principalCount} مدیر <span className="text-[10px] text-blue-700 font-bold">(قانون ۱ مدیر فعال)</span>
            </p>
            <p className="text-[11px] text-blue-700 mt-1 truncate">
              {activePrincipal ? activePrincipal.fullName : 'تعریف نشده'}
            </p>
          </div>

          {/* Vice Principals */}
          <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-700">معاونین مدرسه</span>
              <div className="rounded-xl bg-indigo-50 text-indigo-600 p-1.5">
                <Shield className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-black text-slate-900 mt-2">{vicePrincipalCount} معاون</p>
            <p className="text-[11px] text-indigo-600 font-bold mt-1">دسترسی مدیریتی کامل (n معاون)</p>
          </div>

          {/* Teachers */}
          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700">اساتید و دبیران</span>
              <div className="rounded-xl bg-emerald-50 text-emerald-600 p-1.5">
                <Briefcase className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-black text-slate-900 mt-2">{teacherCount} دبیر فعال</p>
            <p className="text-[11px] text-emerald-600 font-bold mt-1">تخصیص یافته به دروس</p>
          </div>

          {/* Students */}
          <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-sky-700">دانش‌آموزان</span>
              <div className="rounded-xl bg-sky-50 text-sky-600 p-1.5">
                <GraduationCap className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-black text-slate-900 mt-2">{studentCount} دانش‌آموز</p>
            <p className="text-[11px] text-sky-600 font-bold mt-1">کلاس‌بندی شده</p>
          </div>

          {/* Parents */}
          <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700">اولیای متصل</span>
              <div className="rounded-xl bg-amber-50 text-amber-600 p-1.5">
                <HeartHandshake className="h-4 w-4" />
              </div>
            </div>
            <p className="text-xl font-black text-slate-900 mt-2">{parentCount} حساب ولی</p>
            <p className="text-[11px] text-amber-600 font-bold mt-1">متصل به پرونده تحصیلی</p>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* CONTROLS & FILTER BAR */}
        {/* ------------------------------------------------------------------ */}
        <div className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Role Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('ALL')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                همه ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('ADMIN')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'ADMIN'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مدیر مدرسه ({principalCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('VICE_PRINCIPAL')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'VICE_PRINCIPAL'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                معاونان ({vicePrincipalCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('TEACHER')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'TEACHER'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                اساتید ({teacherCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('STUDENT')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'STUDENT'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                دانش‌آموزان ({studentCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedRoleFilter('PARENT')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedRoleFilter === 'PARENT'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                اولیا ({parentCount})
              </button>
            </div>

            {/* Actions: Search & Add User */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1 sm:flex-initial">
                <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی نام، کد ملی، شماره یا کد دانش‌آموزی..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-3 text-xs font-bold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 focus:border-blue-500 focus:outline-hidden"
              >
                <option value="ALL">همه وضعیت‌ها</option>
                <option value="ACTIVE">فقط کاربران فعال</option>
                <option value="INACTIVE">فقط کاربران غیرفعال</option>
              </select>

              <button
                type="button"
                onClick={handleOpenAddModal}
                className="flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition"
              >
                <UserPlus className="h-4 w-4" />
                <span>+ ثبت کاربر جدید</span>
              </button>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* USERS ROSTER TABLE */}
        {/* ------------------------------------------------------------------ */}
        <div className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="text-xs font-bold text-slate-700">
              نمایش {filteredUsers.length} کاربر مطابق فیلتر
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              مدیریت و احراز هویت متمرکز
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100/80 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4 text-center w-12">#</th>
                  <th className="py-3.5 px-4">کاربر و نام خانوادگی</th>
                  <th className="py-3.5 px-4 text-center">نقش و مسئولیت</th>
                  <th className="py-3.5 px-4 text-center font-mono">کد ملی</th>
                  <th className="py-3.5 px-4 text-center font-mono">شماره همراه</th>
                  <th className="py-3.5 px-4">اطلاعات تکمیلی نقش (کلاس/تخصص/فرزندان)</th>
                  <th className="py-3.5 px-4 text-center">وضعیت</th>
                  <th className="py-3.5 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      هیچ کاربری با این مشخصات یافت نشد.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user, idx) => (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 text-center font-mono text-slate-400 font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-bold border border-slate-200 shadow-xs">
                            {user.role === 'ADMIN' && <ShieldCheck className="h-4 w-4 text-blue-600" />}
                            {user.role === 'VICE_PRINCIPAL' && <Shield className="h-4 w-4 text-indigo-600" />}
                            {user.role === 'TEACHER' && <Briefcase className="h-4 w-4 text-emerald-600" />}
                            {user.role === 'STUDENT' && <GraduationCap className="h-4 w-4 text-sky-600" />}
                            {user.role === 'PARENT' && <HeartHandshake className="h-4 w-4 text-amber-600" />}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{user.fullName}</p>
                            {user.email && (
                              <p className="text-[11px] text-slate-400 font-mono">{user.email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block rounded-xl border px-2.5 py-1 text-[11px] font-bold ${getRoleBadgeColor(
                            user.role
                          )}`}
                        >
                          {getRoleLabel(user.role)}
                          {user.role === 'VICE_PRINCIPAL' && user.vicePrincipalType && (
                            <span className="block text-[10px] font-medium opacity-80">
                              ({getViceTypeName(user.vicePrincipalType)})
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-700">
                        {user.nationalCode}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-600">
                        {user.phoneNumber}
                      </td>
                      <td className="py-3 px-4">
                        {/* Student info */}
                        {user.role === 'STUDENT' && (
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 block">
                              {user.classroomName || 'بدون کلاس'}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              کد: {user.studentCode || '---'} | رشته: {user.major}
                            </span>
                          </div>
                        )}

                        {/* Teacher info */}
                        {user.role === 'TEACHER' && (
                          <div className="space-y-0.5">
                            <span className="font-bold text-emerald-800 block">
                              {user.teacherSpecialization || 'مدرس دروس عمومی'}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              مدرک: {user.teacherDegree || 'کارشناسی'}
                            </span>
                          </div>
                        )}

                        {/* Vice Principal info */}
                        {user.role === 'VICE_PRINCIPAL' && (
                          <span className="text-indigo-800 font-bold">
                            {getViceTypeName(user.vicePrincipalType)} - اختیارات کامل اجرایی
                          </span>
                        )}

                        {/* Principal info */}
                        {user.role === 'ADMIN' && (
                          <span className="text-blue-900 font-bold flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                            مدیریت عالیه و ریاست واحد آموزشی
                          </span>
                        )}

                        {/* Parent linked students info */}
                        {user.role === 'PARENT' && (
                          <div className="space-y-1">
                            {user.linkedStudents && user.linkedStudents.length > 0 ? (
                              user.linkedStudents.map((child) => (
                                <div
                                  key={child.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] text-amber-900 font-bold ml-1"
                                >
                                  <GraduationCap className="h-3 w-3 text-amber-600" />
                                  <span>{child.fullName}</span>
                                  <span className="text-[10px] text-amber-700">({child.relationshipType === 'FATHER' ? 'پدر' : child.relationshipType === 'MOTHER' ? 'مادر' : 'قیم'})</span>
                                </div>
                              ))
                            ) : (
                              <span className="text-rose-600 font-bold text-[11px] flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                بدون انتساب به پرونده فرزند
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                            user.isActive
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          {user.isActive ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              <span>فعال</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5 text-slate-400" />
                              <span>غیرفعال</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            title="ویرایش کاربر"
                            onClick={() => handleOpenEditModal(user)}
                            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 hover:text-blue-600 transition shadow-2xs"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="ریست گذرواژه"
                            onClick={() => setResetPasswordUser(user)}
                            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition shadow-2xs"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="حذف کاربر"
                            onClick={() => setDeletingUser(user)}
                            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition shadow-2xs"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* ADD / EDIT USER MODAL */}
        {/* ------------------------------------------------------------------ */}
        {(isAddModalOpen || editingUser) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
            <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 my-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      {editingUser ? `ویرایش کاربر «${editingUser.fullName}»` : 'ثبت و تعریف کاربر جدید'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      انتخاب نقش، ثبت هویت ملی و تنظیم دسترسی‌های آموزشی
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="space-y-4 pt-4">
                {/* Role Selector Tabs */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    نقش کاربری در مدرسه:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormRole('ADMIN')}
                      className={`rounded-2xl border p-2.5 text-center text-xs font-bold transition ${
                        formRole === 'ADMIN'
                          ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4 mx-auto mb-1 text-blue-600" />
                      <span>مدیر مدرسه</span>
                      <span className="block text-[9px] text-blue-700 mt-0.5">(تک‌مدیر)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormRole('VICE_PRINCIPAL')}
                      className={`rounded-2xl border p-2.5 text-center text-xs font-bold transition ${
                        formRole === 'VICE_PRINCIPAL'
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Shield className="h-4 w-4 mx-auto mb-1 text-indigo-600" />
                      <span>معاون مدرسه</span>
                      <span className="block text-[9px] text-indigo-700 mt-0.5">(نامحدود)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormRole('TEACHER')}
                      className={`rounded-2xl border p-2.5 text-center text-xs font-bold transition ${
                        formRole === 'TEACHER'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Briefcase className="h-4 w-4 mx-auto mb-1 text-emerald-600" />
                      <span>دبیر / استاد</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormRole('STUDENT')}
                      className={`rounded-2xl border p-2.5 text-center text-xs font-bold transition ${
                        formRole === 'STUDENT'
                          ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <GraduationCap className="h-4 w-4 mx-auto mb-1 text-sky-600" />
                      <span>دانش‌آموز</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormRole('PARENT')}
                      className={`rounded-2xl border p-2.5 text-center text-xs font-bold transition ${
                        formRole === 'PARENT'
                          ? 'border-amber-600 bg-amber-50 text-amber-900 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <HeartHandshake className="h-4 w-4 mx-auto mb-1 text-amber-600" />
                      <span>ولی دانش‌آموز</span>
                    </button>
                  </div>
                </div>

                {/* Principal 1-Active Constraint Notice */}
                {formRole === 'ADMIN' && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
                    <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-black">قانون سیستمی: یک مدیر مدرسه فعال (1 Principal)</strong>
                      <p className="mt-0.5 text-blue-800 leading-relaxed text-[11px]">
                        سامانه در هر لحظه دقیقاً ۱ مدیر کل فعال می‌پذیرد. در صورتی که این کاربر به عنوان مدیر فعال ذخیره شود، مدیر قبلی به‌صورت خودکار جایگزین خواهد شد. برای کادر اجرایی دیگر می‌توانید نقش «معاون مدرسه» با اختیارات کامل را انتخاب نمایید.
                      </p>
                    </div>
                  </div>
                )}

                {/* General Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">نام و نام خانوادگی:</label>
                    <input
                      type="text"
                      required
                      value={formFullName}
                      onChange={(e) => setFormFullName(e.target.value)}
                      placeholder="مثال: دکتر امیررضا محمدی"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">کد ملی (۱۰ رقمی):</label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={formNationalCode}
                      onChange={(e) => setFormNationalCode(e.target.value)}
                      placeholder="مثال: 0012345678"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono font-bold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">شماره تلفن همراه:</label>
                    <input
                      type="tel"
                      required
                      value={formPhoneNumber}
                      onChange={(e) => setFormPhoneNumber(e.target.value)}
                      placeholder="مثال: 09121234567"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono font-bold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">پست الکترونیک (اختیاری):</label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="user@school.ir"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono font-bold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* ROLE SPECIFIC FIELDS */}

                {/* 1. Vice Principal Type */}
                {formRole === 'VICE_PRINCIPAL' && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                    <label className="block text-xs font-bold text-indigo-900 mb-1">
                      سمت و نوع معاونت مدرسه:
                    </label>
                    <select
                      value={formViceType}
                      onChange={(e) => setFormViceType(e.target.value as any)}
                      className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                    >
                      <option value="EDUCATIONAL">معاونت آموزشی (مدیریت کلاس‌ها، دروس، کارنامه‌ها و برنامه‌ریزی)</option>
                      <option value="DISCIPLINARY">معاونت انضباطی و پرورشی (دفتر انضباطی، غیبت‌ها و موارد رفتاری)</option>
                      <option value="EXECUTIVE">معاونت اجرایی و فناوری (پشتیبانی، حساب‌ها و ثبت‌نام)</option>
                    </select>
                  </div>
                )}

                {/* 2. Teacher Specialty */}
                {formRole === 'TEACHER' && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-emerald-900">
                        رشته / تخصص تدریس (دروس تخصیص یافته):
                      </label>
                      <input
                        type="text"
                        value={formTeacherSpecialization}
                        onChange={(e) => setFormTeacherSpecialization(e.target.value)}
                        placeholder="مثال: فیزیک پایه دوازدهم و یازدهم"
                        className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-emerald-900">
                        مدرک تحصیلی:
                      </label>
                      <select
                        value={formTeacherDegree}
                        onChange={(e) => setFormTeacherDegree(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                      >
                        <option value="کارشناسی">کارشناسی</option>
                        <option value="کارشناسی ارشد">کارشناسی ارشد</option>
                        <option value="دکتری تخصصی">دکتری تخصصی</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 3. Student Classroom & Major */}
                {formRole === 'STUDENT' && (
                  <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-sky-900">
                          کلاس تحصیلی تخصیص یافته:
                        </label>
                        <select
                          value={formClassroomId}
                          onChange={(e) => setFormClassroomId(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                        >
                          {AVAILABLE_CLASSROOMS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-sky-900">
                          رشته تحصیلی:
                        </label>
                        <select
                          value={formMajor}
                          onChange={(e) => setFormMajor(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                        >
                          <option value="ریاضی و فیزیک">ریاضی و فیزیک</option>
                          <option value="علوم تجربی">علوم تجربی</option>
                          <option value="ادبیات و علوم انسانی">ادبیات و علوم انسانی</option>
                          <option value="عمومی">عمومی متوسطه اول</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-sky-900">
                        کد دانش‌آموزی (اختیاری):
                      </label>
                      <input
                        type="text"
                        value={formStudentCode}
                        onChange={(e) => setFormStudentCode(e.target.value)}
                        placeholder="STD-1403-..."
                        className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                )}

                {/* 4. Parent Student Linking System */}
                {formRole === 'PARENT' && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-amber-900">
                        پیوند حساب ولی به پرونده فرزند(ان):
                      </label>
                      <span className="text-[11px] text-amber-700 font-bold">
                        {formLinkedStudentIds.length} دانش‌آموز انتخاب شده
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600">
                      دانش‌آموزان تحت سرپرستی این ولی را تیک بزنید و نسبت (پدر، مادر یا قیم) را مشخص کنید:
                    </p>

                    <div className="max-h-48 overflow-y-auto space-y-2 rounded-xl bg-white p-3 border border-amber-200">
                      {allStudents.map((std) => {
                        const isLinked = formLinkedStudentIds.some((l) => l.studentId === std.id);
                        const currentLink = formLinkedStudentIds.find((l) => l.studentId === std.id);

                        return (
                          <div
                            key={std.id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                              isLinked
                                ? 'bg-amber-50/80 border-amber-300'
                                : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <label className="flex items-center gap-2 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={isLinked}
                                onChange={() => handleToggleLinkedStudent(std.id)}
                                className="h-4 w-4 rounded-md text-amber-600 focus:ring-amber-500 border-slate-300"
                              />
                              <div>
                                <span className="font-bold text-slate-900 text-xs block">{std.fullName}</span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {std.classroomName} | کد ملی: {std.nationalCode}
                                </span>
                              </div>
                            </label>

                            {isLinked && (
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-amber-800">نسبت:</span>
                                <select
                                  value={currentLink?.relation || 'FATHER'}
                                  onChange={(e) =>
                                    handleChangeStudentRelation(std.id, e.target.value as any)
                                  }
                                  className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-800"
                                >
                                  <option value="FATHER">پدر</option>
                                  <option value="MOTHER">مادر</option>
                                  <option value="LEGAL_GUARDIAN">قیم قانونی</option>
                                </select>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Active Switch */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">وضعیت حساب کاربری:</span>
                    <span className="text-[11px] text-slate-500">
                      کاربران غیرفعال امکان ورود به سامانه و ثبت اطلاعات را نخواهند داشت.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormIsActive(!formIsActive)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      formIsActive ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {formIsActive ? 'حساب فعال' : 'حساب غیرفعال'}
                  </button>
                </div>

                {/* Form Buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setEditingUser(null);
                    }}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition"
                  >
                    <Save className="h-4 w-4" />
                    <span>{editingUser ? 'ذخیره تغییرات' : 'ثبت و صدور دسترسی'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* DELETE USER CONFIRMATION MODAL */}
        {/* ------------------------------------------------------------------ */}
        {deletingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95">
              <div className="flex items-center gap-3 text-rose-600 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200">
                  <Trash2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">حذف کاربر از سیستم</h3>
                  <p className="text-xs text-rose-600 font-bold">این اقدام غیرقابل بازگشت است</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                آیا از حذف کامل کاربر <strong className="text-slate-900">«{deletingUser.fullName}»</strong> با کد ملی <span className="font-mono font-bold text-slate-800">{deletingUser.nationalCode}</span> و نقش {getRoleLabel(deletingUser.role)} اطمینان دارید؟
              </p>

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setDeletingUser(null)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="rounded-2xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-sm"
                >
                  تأیید و حذف کاربر
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* RESET PASSWORD CONFIRMATION MODAL */}
        {/* ------------------------------------------------------------------ */}
        {resetPasswordUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95">
              <div className="flex items-center gap-3 text-amber-600 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">صدور گذرواژه موقت</h3>
                  <p className="text-xs text-amber-700 font-bold">ارسال پیامک رمز عبور جدید</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                رمز عبور کاربر <strong className="text-slate-900">«{resetPasswordUser.fullName}»</strong> بازنشانی شده و گذرواژه موقت ۸ رقمی به شماره تلفن همراه <span className="font-mono font-bold text-slate-800">{resetPasswordUser.phoneNumber}</span> ارسال خواهد شد.
              </p>

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetPassword}
                  className="rounded-2xl bg-amber-600 px-5 py-2 text-xs font-bold text-white hover:bg-amber-700 shadow-sm"
                >
                  ارسال رمز عبور موقت
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
