import { NextRequest, NextResponse } from 'next/server';

// ----------------------------------------------------------------------------
// IN-MEMORY SEEDED DATABASE FOR MOCK / OFFLINE CAPABILITIES
// ----------------------------------------------------------------------------

interface SeedDatabase {
  classrooms: any[];
  subjects: any[];
  teacherAssignments: any[];
  students: any[];
  teachers: any[];
  enrollments: any[];
  assignments: any[];
  submissions: Record<string, any[]>;
  attendance: Record<string, any>;
  discipline: any[];
  continuousGrades: Record<string, any[]>;
  reportCards: any[];
}

const db: SeedDatabase = {
  classrooms: [
    {
      id: 'cls-1',
      name: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      gradeLevel: 'پایه دوازدهم',
      stream: 'MATHEMATICS',
      academicYear: '۱۴۰۳-۱۴۰۴',
      capacity: 32,
      enrolledCount: 8,
      roomNumber: '۲۰۱',
      isActive: true,
    },
    {
      id: 'cls-2',
      name: 'کلاس دوازدهم تجربی ۱ (رازی)',
      gradeLevel: 'پایه دوازدهم',
      stream: 'EXPERIMENTAL_SCIENCES',
      academicYear: '۱۴۰۳-۱۴۰۴',
      capacity: 30,
      enrolledCount: 6,
      roomNumber: '۲۰۲',
      isActive: true,
    },
    {
      id: 'cls-3',
      name: 'کلاس یازدهم ریاضی ۱ (خوارزمی)',
      gradeLevel: 'پایه یازدهم',
      stream: 'MATHEMATICS',
      academicYear: '۱۴۰۳-۱۴۰۴',
      capacity: 28,
      enrolledCount: 6,
      roomNumber: '۱۰۴',
      isActive: true,
    },
    {
      id: 'cls-4',
      name: 'کلاس دهم انسانی ۱ (حافظ)',
      gradeLevel: 'پایه دهم',
      stream: 'HUMANITIES',
      academicYear: '۱۴۰۳-۱۴۰۴',
      capacity: 30,
      enrolledCount: 5,
      roomNumber: '۱۰۱',
      isActive: true,
    },
  ],

  subjects: [
    {
      id: 'sub-1',
      name: 'حسابان و دیفرانسیل ۲',
      code: 'MATH-12',
      credits: 4,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: 'حسابان پیشرفته، مشتق و انتگرال و کاربردهای آن',
    },
    {
      id: 'sub-2',
      name: 'فیزیک پیشرفته ۳',
      code: 'PHYS-12',
      credits: 3,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: 'حرکت‌شناسی، دینامیک، نوسان و امواج و فیزیک اتمی',
    },
    {
      id: 'sub-3',
      name: 'زیست‌شناسی تخصصی ۳',
      code: 'BIO-12',
      credits: 4,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: 'ژنتیک، مولکول‌های اطلاعاتی، انتقال انرژی و فناوری زیستی',
    },
    {
      id: 'sub-4',
      name: 'شیمی ۳',
      code: 'CHEM-12',
      credits: 3,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: 'مولکول‌ها در خدمت سلامت، آسایش و ساخت وسایل زندگی',
    },
    {
      id: 'sub-5',
      name: 'فارسی و نگارش ۳',
      code: 'LIT-12',
      credits: 2,
      gradeLevel: 'پایه دوازدهم',
      isOptional: false,
      description: 'آرایه‌های ادبی، دستور زبان و مهارت‌های نوشتاری',
    },
  ],

  teacherAssignments: [
    {
      id: 'ta-1',
      teacherId: 'tea-1',
      teacherName: 'دکتر آرش رضایی',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-1',
      subjectName: 'حسابان و دیفرانسیل ۲',
      weeklyHours: 4,
    },
    {
      id: 'ta-2',
      teacherId: 'tea-1',
      teacherName: 'دکتر آرش رضایی',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-2',
      subjectName: 'فیزیک پیشرفته ۳',
      weeklyHours: 3,
    },
    {
      id: 'ta-3',
      teacherId: 'tea-2',
      teacherName: 'استاد مریم طهرانی',
      classroomId: 'cls-2',
      classroomName: 'کلاس دوازدهم تجربی ۱ (رازی)',
      subjectId: 'sub-3',
      subjectName: 'زیست‌شناسی تخصصی ۳',
      weeklyHours: 4,
    },
    {
      id: 'ta-4',
      teacherId: 'tea-3',
      teacherName: 'مهندس محسن مرادی',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-4',
      subjectName: 'شیمی ۳',
      weeklyHours: 3,
    },
  ],

  teachers: [
    {
      id: 'tea-1',
      fullName: 'دکتر آرش رضایی',
      nationalCode: '0019876543',
      phoneNumber: '09121112233',
      role: 'TEACHER',
      isActive: true,
      teacherProfile: {
        teacherCode: 'TCH-4031',
        specialization: 'ریاضیات کاربردی و فیزیک',
        academicDegree: 'دکتری تخصصی',
      },
    },
    {
      id: 'tea-2',
      fullName: 'استاد مریم طهرانی',
      nationalCode: '0028765432',
      phoneNumber: '09122223344',
      role: 'TEACHER',
      isActive: true,
      teacherProfile: {
        teacherCode: 'TCH-4032',
        specialization: 'زیست‌شناسی سلولی مولکولی',
        academicDegree: 'کارشناسی ارشد',
      },
    },
    {
      id: 'tea-3',
      fullName: 'مهندس محسن مرادی',
      nationalCode: '0037654321',
      phoneNumber: '09123334455',
      role: 'TEACHER',
      isActive: true,
      teacherProfile: {
        teacherCode: 'TCH-4033',
        specialization: 'مهندسی شیمی و نانوفناوری',
        academicDegree: 'کارشناسی ارشد',
      },
    },
  ],

  students: [
    {
      id: 'stu-1',
      fullName: 'علیرضا محمدی',
      nationalCode: '0012345678',
      phoneNumber: '09124445566',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031001',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-2',
      fullName: 'محمدمهدی کاظمی',
      nationalCode: '0023456789',
      phoneNumber: '09125556677',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031002',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-3',
      fullName: 'امیرحسین رضایی',
      nationalCode: '0034567890',
      phoneNumber: '09126667788',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031003',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-4',
      fullName: 'سهراب سپهری',
      nationalCode: '0045678901',
      phoneNumber: '09127778899',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031004',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-5',
      fullName: 'پوریا حیدری',
      nationalCode: '0056789012',
      phoneNumber: '09128889900',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031005',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-6',
      fullName: 'دانیال شمس',
      nationalCode: '0067890123',
      phoneNumber: '09129990011',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031006',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-7',
      fullName: 'کیانوش افشار',
      nationalCode: '0078901234',
      phoneNumber: '09120001122',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031007',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
    {
      id: 'stu-8',
      fullName: 'حسام‌الدین نوری',
      nationalCode: '0089012345',
      phoneNumber: '09121119988',
      role: 'STUDENT',
      isActive: true,
      studentProfile: {
        studentCode: '4031008',
        gradeLevelName: 'پایه دوازدهم',
        major: 'ریاضی و فیزیک',
      },
    },
  ],

  enrollments: [
    {
      id: 'enr-1',
      studentId: 'stu-1',
      studentName: 'علیرضا محمدی',
      studentCode: '4031001',
      nationalCode: '0012345678',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-2',
      studentId: 'stu-2',
      studentName: 'محمدمهدی کاظمی',
      studentCode: '4031002',
      nationalCode: '0023456789',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-3',
      studentId: 'stu-3',
      studentName: 'امیرحسین رضایی',
      studentCode: '4031003',
      nationalCode: '0034567890',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-4',
      studentId: 'stu-4',
      studentName: 'سهراب سپهری',
      studentCode: '4031004',
      nationalCode: '0045678901',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-5',
      studentId: 'stu-5',
      studentName: 'پوریا حیدری',
      studentCode: '4031005',
      nationalCode: '0056789012',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-6',
      studentId: 'stu-6',
      studentName: 'دانیال شمس',
      studentCode: '4031006',
      nationalCode: '0067890123',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-7',
      studentId: 'stu-7',
      studentName: 'کیانوش افشار',
      studentCode: '4031007',
      nationalCode: '0078901234',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
    {
      id: 'enr-8',
      studentId: 'stu-8',
      studentName: 'حسام‌الدین نوری',
      studentCode: '4031008',
      nationalCode: '0089012345',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      enrolledAt: '۱۴۰۳/۰۷/۰۱',
      status: 'ACTIVE',
    },
  ],

  assignments: [
    {
      id: 'asg-1',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-1',
      subjectName: 'حسابان و دیفرانسیل ۲',
      teacherId: 'tea-1',
      teacherName: 'دکتر آرش رضایی',
      title: 'تمرین سری چهارم: کاربرد مشتق در بهینه‌سازی و رسم نمودار',
      description: 'مسائل بخش ۳ فصل دوم از صفحه ۵۶ تا ۶۰ را به صورت تشریحی حل نموده و تصویر دست‌نویس با کیفیت را در قالب PDF بارگذاری کنید.',
      maxScore: 20,
      dueDate: '۱۴۰۳/۰۸/۳۰',
      allowLateSubmissions: true,
      submissionsCount: 6,
      totalStudents: 8,
      status: 'ACTIVE',
      createdAt: '۱۴۰۳/۰۸/۲۰',
    },
    {
      id: 'asg-2',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-2',
      subjectName: 'فیزیک پیشرفته ۳',
      teacherId: 'tea-1',
      teacherName: 'دکتر آرش رضایی',
      title: 'گزارش کار آزمایشگاه: قانون القای فارادی و خودالقایی',
      description: 'گزارش آزمایش شبیه‌سازی PhET را همراه با نمودار ولتاژ بر حسب زمان و محاسبات خطای آزمایش آماده نمایید.',
      maxScore: 20,
      dueDate: '۱۴۰۳/۰۹/۰۵',
      allowLateSubmissions: false,
      submissionsCount: 4,
      totalStudents: 8,
      status: 'ACTIVE',
      createdAt: '۱۴۰۳/۰۸/۲۲',
    },
    {
      id: 'asg-3',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      subjectId: 'sub-4',
      subjectName: 'شیمی ۳',
      teacherId: 'tea-3',
      teacherName: 'مهندس محسن مرادی',
      title: 'آزمون دوره‌ای اسیدها و بازها و ثابت تعادل (Ka و Kb)',
      description: 'حل ده مسئله ترکیبی پی اچ، غلظت یون هیدرونیوم و واکنش‌های خنثی‌شدن.',
      maxScore: 20,
      dueDate: '۱۴۰۳/۰۹/۱۰',
      allowLateSubmissions: true,
      submissionsCount: 2,
      totalStudents: 8,
      status: 'ACTIVE',
      createdAt: '۱۴۰۳/۰۸/۲۵',
    },
  ],

  submissions: {
    'asg-1': [
      {
        id: 'subm-1',
        assignmentId: 'asg-1',
        studentId: 'stu-1',
        studentName: 'علیرضا محمدی',
        studentCode: '4031001',
        submittedAt: '۱۴۰۳/۰۸/۲۴ - ۱۸:۳۰',
        isLate: false,
        fileUrl: '#',
        fileName: 'Alireza_Mohammadi_Calculus_HW4.pdf',
        fileSize: '۲.۴ مگابایت',
        score: 19.5,
        qualitativeFeedback: 'حل بسیار منظم و با استدلال دقیق هندسی. در سوال ۴ نقطه عطف با دقت محاسبه شد.',
        gradedAt: '۱۴۰۳/۰۸/۲۵',
        gradedBy: 'دکتر آرش رضایی',
      },
      {
        id: 'subm-2',
        assignmentId: 'asg-1',
        studentId: 'stu-2',
        studentName: 'محمدمهدی کاظمی',
        studentCode: '4031002',
        submittedAt: '۱۴۰۳/۰۸/۲۵ - ۲۰:۱۵',
        isLate: false,
        fileUrl: '#',
        fileName: 'Kazemi_HW4.pdf',
        fileSize: '۱.۸ مگابایت',
        score: 18.0,
        qualitativeFeedback: 'خوب، فقط در محاسبه تقعر تابع کسری علامت مشتق دوم اشتباه شده بود.',
        gradedAt: '۱۴۰۳/۰۸/۲۶',
        gradedBy: 'دکتر آرش رضایی',
      },
      {
        id: 'subm-3',
        assignmentId: 'asg-1',
        studentId: 'stu-3',
        studentName: 'امیرحسین رضایی',
        studentCode: '4031003',
        submittedAt: '۱۴۰۳/۰۸/۲۶ - ۱۰:۰۰',
        isLate: false,
        fileUrl: '#',
        fileName: 'Rezaei_Derivative_HW.pdf',
        fileSize: '۳.۱ مگابایت',
        score: null,
        qualitativeFeedback: null,
        gradedAt: null,
        gradedBy: null,
      },
      {
        id: 'subm-4',
        assignmentId: 'asg-1',
        studentId: 'stu-4',
        studentName: 'سهراب سپهری',
        studentCode: '4031004',
        submittedAt: '۱۴۰۳/۰۸/۲۶ - ۲۲:۴۰',
        isLate: false,
        fileUrl: '#',
        fileName: 'Sepehri_HW4.pdf',
        fileSize: '۱.۵ مگابایت',
        score: null,
        qualitativeFeedback: null,
        gradedAt: null,
        gradedBy: null,
      },
      {
        id: 'subm-5',
        assignmentId: 'asg-1',
        studentId: 'stu-5',
        studentName: 'پوریا حیدری',
        studentCode: '4031005',
        submittedAt: '۱۴۰۳/۰۸/۲۷ - ۰۸:۱۰',
        isLate: false,
        fileUrl: '#',
        fileName: 'Heydari_Solutions.pdf',
        fileSize: '۲.۰ مگابایت',
        score: 20.0,
        qualitativeFeedback: 'عالی، کامل‌ترین پاسخ به همراه رسم دقیق مجانب‌های مایل.',
        gradedAt: '۱۴۰۳/۰۸/۲۷',
        gradedBy: 'دکتر آرش رضایی',
      },
      {
        id: 'subm-6',
        assignmentId: 'asg-1',
        studentId: 'stu-6',
        studentName: 'دانیال شمس',
        studentCode: '4031006',
        submittedAt: '۱۴۰۳/۰۸/۲۷ - ۲۳:۵۵',
        isLate: true,
        fileUrl: '#',
        fileName: 'Shams_Calculus.pdf',
        fileSize: '۱.۲ مگابایت',
        score: null,
        qualitativeFeedback: null,
        gradedAt: null,
        gradedBy: null,
      },
    ],
  },

  attendance: {},

  discipline: [
    {
      id: 'disc-1',
      studentId: 'stu-1',
      studentName: 'علیرضا محمدی',
      studentCode: '4031001',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      incidentType: 'MERIT',
      title: 'کسب رتبه نخست در آزمون جامع المپیاد ریاضی',
      description: 'کسب رتبه ممتاز در مرحله آزمایشی المپیاد کشوری و حل نمونه سوالات برای هم‌کلاسی‌ها.',
      severity: 'HIGH',
      pointImpact: 1.5,
      parentNotified: true,
      incidentDate: '۱۴۰۳/۰۸/۱۵',
      recordedBy: 'دکتر آرش رضایی',
      createdAt: '۱۴۰۳/۰۸/۱۵',
    },
    {
      id: 'disc-2',
      studentId: 'stu-3',
      studentName: 'امیرحسین رضایی',
      studentCode: '4031003',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      incidentType: 'DISCIPLINARY',
      title: 'تأخیر غیرموجه در زنگ اول آزمایشگاه فیزیک',
      description: 'ورود با ۳۰ دقیقه تأخیر به کلاس و عدم ارائه توجیه موجه.',
      severity: 'LOW',
      pointImpact: -0.5,
      parentNotified: true,
      incidentDate: '۱۴۰۳/۰۸/۱۸',
      recordedBy: 'دکتر آرش رضایی',
      createdAt: '۱۴۰۳/۰۸/۱۸',
    },
    {
      id: 'disc-3',
      studentId: 'stu-5',
      studentName: 'پوریا حیدری',
      studentCode: '4031005',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      incidentType: 'MERIT',
      title: 'همکاری ویژه در آماده‌سازی کارگاه نانو و تجهیزات علمی',
      description: 'مشارکت فعال خارج از ساعات کلاسی برای نظم‌بخشی به محیط آموزشی.',
      severity: 'MEDIUM',
      pointImpact: 1.0,
      parentNotified: true,
      incidentDate: '۱۴۰۳/۰۸/۲۱',
      recordedBy: 'مهندس محسن مرادی',
      createdAt: '۱۴۰۳/۰۸/۲۱',
    },
  ],

  continuousGrades: {
    'cls-1_sub-1': [
      { studentId: 'stu-1', studentName: 'علیرضا محمدی', studentCode: '4031001', midterm1Score: 19.5, final1Score: 20.0, midterm2Score: 19.0, final2Score: 19.75, averageScore: 19.6 },
      { studentId: 'stu-2', studentName: 'محمدمهدی کاظمی', studentCode: '4031002', midterm1Score: 17.5, final1Score: 18.0, midterm2Score: 18.5, final2Score: 18.0, averageScore: 18.0 },
      { studentId: 'stu-3', studentName: 'امیرحسین رضایی', studentCode: '4031003', midterm1Score: 16.0, final1Score: 15.5, midterm2Score: 17.0, final2Score: 16.5, averageScore: 16.25 },
      { studentId: 'stu-4', studentName: 'سهراب سپهری', studentCode: '4031004', midterm1Score: 18.0, final1Score: 17.5, midterm2Score: 18.0, final2Score: 18.5, averageScore: 18.0 },
      { studentId: 'stu-5', studentName: 'پوریا حیدری', studentCode: '4031005', midterm1Score: 20.0, final1Score: 19.5, midterm2Score: 20.0, final2Score: 20.0, averageScore: 19.85 },
      { studentId: 'stu-6', studentName: 'دانیال شمس', studentCode: '4031006', midterm1Score: 14.5, final1Score: 15.0, midterm2Score: 14.0, final2Score: 15.5, averageScore: 14.75 },
      { studentId: 'stu-7', studentName: 'کیانوش افشار', studentCode: '4031007', midterm1Score: 18.5, final1Score: 19.0, midterm2Score: 18.5, final2Score: 19.0, averageScore: 18.75 },
      { studentId: 'stu-8', studentName: 'حسام‌الدین نوری', studentCode: '4031008', midterm1Score: 16.5, final1Score: 17.0, midterm2Score: 16.0, final2Score: 16.5, averageScore: 16.5 },
    ],
  },

  reportCards: [
    {
      id: 'rc-1',
      studentId: 'stu-1',
      studentName: 'علیرضا محمدی',
      studentCode: '4031001',
      nationalCode: '0012345678',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      term: 'TERM_1',
      academicYear: '۱۴۰۳-۱۴۰۴',
      subjectGrades: [
        { subjectId: 'sub-1', subjectName: 'حسابان ۲', credits: 4, score: 19.75 },
        { subjectId: 'sub-2', subjectName: 'فیزیک ۳', credits: 3, score: 19.5 },
        { subjectId: 'sub-4', subjectName: 'شیمی ۳', credits: 3, score: 19.0 },
        { subjectId: 'sub-5', subjectName: 'فارسی ۳', credits: 2, score: 18.5 },
      ],
      weightedGPA: 19.33,
      disciplineGrade: 20.0,
      rankInClass: 2,
      totalStudentsInClass: 8,
      status: 'PASSED',
      isLocked: false,
      issuedAt: '۱۴۰۳/۱۰/۲۸',
    },
    {
      id: 'rc-2',
      studentId: 'stu-5',
      studentName: 'پوریا حیدری',
      studentCode: '4031005',
      nationalCode: '0056789012',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      term: 'TERM_1',
      academicYear: '۱۴۰۳-۱۴۰۴',
      subjectGrades: [
        { subjectId: 'sub-1', subjectName: 'حسابان ۲', credits: 4, score: 20.0 },
        { subjectId: 'sub-2', subjectName: 'فیزیک ۳', credits: 3, score: 19.75 },
        { subjectId: 'sub-4', subjectName: 'شیمی ۳', credits: 3, score: 19.5 },
        { subjectId: 'sub-5', subjectName: 'فارسی ۳', credits: 2, score: 19.0 },
      ],
      weightedGPA: 19.65,
      disciplineGrade: 20.0,
      rankInClass: 1,
      totalStudentsInClass: 8,
      status: 'PASSED',
      isLocked: false,
      issuedAt: '۱۴۰۳/۱۰/۲۸',
    },
    {
      id: 'rc-3',
      studentId: 'stu-2',
      studentName: 'محمدمهدی کاظمی',
      studentCode: '4031002',
      nationalCode: '0023456789',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      term: 'TERM_1',
      academicYear: '۱۴۰۳-۱۴۰۴',
      subjectGrades: [
        { subjectId: 'sub-1', subjectName: 'حسابان ۲', credits: 4, score: 18.0 },
        { subjectId: 'sub-2', subjectName: 'فیزیک ۳', credits: 3, score: 17.5 },
        { subjectId: 'sub-4', subjectName: 'شیمی ۳', credits: 3, score: 18.0 },
        { subjectId: 'sub-5', subjectName: 'فارسی ۳', credits: 2, score: 17.0 },
      ],
      weightedGPA: 17.71,
      disciplineGrade: 19.5,
      rankInClass: 4,
      totalStudentsInClass: 8,
      status: 'PASSED',
      isLocked: false,
      issuedAt: '۱۴۰۳/۱۰/۲۸',
    },
    {
      id: 'rc-4',
      studentId: 'stu-6',
      studentName: 'دانیال شمس',
      studentCode: '4031006',
      nationalCode: '0067890123',
      classroomId: 'cls-1',
      classroomName: 'کلاس دوازدهم ریاضی ۱ (ابوریحان)',
      term: 'TERM_1',
      academicYear: '۱۴۰۳-۱۴۰۴',
      subjectGrades: [
        { subjectId: 'sub-1', subjectName: 'حسابان ۲', credits: 4, score: 14.5 },
        { subjectId: 'sub-2', subjectName: 'فیزیک ۳', credits: 3, score: 14.0 },
        { subjectId: 'sub-4', subjectName: 'شیمی ۳', credits: 3, score: 15.0 },
        { subjectId: 'sub-5', subjectName: 'فارسی ۳', credits: 2, score: 14.0 },
      ],
      weightedGPA: 14.42,
      disciplineGrade: 18.0,
      rankInClass: 8,
      totalStudentsInClass: 8,
      status: 'PASSED',
      isLocked: false,
      issuedAt: '۱۴۰۳/۱۰/۲۸',
    },
  ],
};

// ----------------------------------------------------------------------------
// HANDLER ROUTING
// ----------------------------------------------------------------------------

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join('/');
  const { searchParams } = new URL(req.url);

  // 1. Classrooms
  if (path === 'academics/classrooms') {
    return NextResponse.json(db.classrooms);
  }

  // 2. Subjects
  if (path === 'academics/subjects') {
    return NextResponse.json(db.subjects);
  }

  // 3. Teacher Assignments
  if (path === 'academics/teacher-assignments') {
    return NextResponse.json(db.teacherAssignments);
  }

  // 4. Enrollments & Users
  if (path === 'academics/enrollments') {
    const classroomId = searchParams.get('classroomId');
    if (classroomId) {
      return NextResponse.json(db.enrollments.filter((e) => e.classroomId === classroomId));
    }
    return NextResponse.json(db.enrollments);
  }

  if (path === 'users/students') {
    return NextResponse.json(db.students);
  }

  if (path === 'users/teachers') {
    return NextResponse.json(db.teachers);
  }

  // 5. Attendance Sheet
  if (path === 'attendance/sheet') {
    const classroomId = searchParams.get('classroomId') || 'cls-1';
    const date = searchParams.get('date') || '۱۴۰۳/۰۸/۲۶';
    const periodNumber = parseInt(searchParams.get('periodNumber') || '1', 10);
    const key = `${classroomId}_${date}_${periodNumber}`;

    if (db.attendance[key]) {
      return NextResponse.json(db.attendance[key]);
    }

    const classroom = db.classrooms.find((c) => c.id === classroomId) || db.classrooms[0];
    const classEnrollments = db.enrollments.filter((e) => e.classroomId === classroomId);

    // Initial default: all students PRESENT
    const sheet = {
      classroomId: classroom.id,
      classroomName: classroom.name,
      date,
      periodNumber,
      totalStudents: classEnrollments.length,
      presentCount: classEnrollments.length,
      excusedCount: 0,
      unexcusedCount: 0,
      tardyCount: 0,
      records: classEnrollments.map((enr, idx) => ({
        studentId: enr.studentId,
        studentName: enr.studentName,
        studentCode: enr.studentCode,
        nationalCode: enr.nationalCode,
        status: idx === 2 ? 'TARDY' : 'PRESENT',
        tardyMinutes: idx === 2 ? 15 : 0,
        excuseNote: idx === 2 ? 'تأخیر به علت ترافیک سرویس' : '',
      })),
    };

    // Calculate actual initial counts
    sheet.presentCount = sheet.records.filter((r: any) => r.status === 'PRESENT').length;
    sheet.tardyCount = sheet.records.filter((r: any) => r.status === 'TARDY').length;

    db.attendance[key] = sheet;
    return NextResponse.json(sheet);
  }

  // 6. Assignments & Submissions
  if (path === 'assignments') {
    return NextResponse.json(db.assignments);
  }

  if (path.startsWith('assignments/') && path.endsWith('/submissions')) {
    const parts = path.split('/');
    const assignmentId = parts[1];
    return NextResponse.json(db.submissions[assignmentId] || []);
  }

  if (path.startsWith('assignments/') && !path.includes('/submissions')) {
    const assignmentId = path.split('/')[1];
    const item = db.assignments.find((a) => a.id === assignmentId);
    if (!item) return NextResponse.json({ detail: 'تکلیف یافت نشد' }, { status: 404 });
    return NextResponse.json(item);
  }

  // 7. Discipline
  if (path === 'discipline/records') {
    return NextResponse.json(db.discipline);
  }

  if (path === 'discipline/summary') {
    const summary = db.students.map((stu) => {
      const stuRecords = db.discipline.filter((d) => d.studentId === stu.id);
      let score = 20.0;
      let merits = 0;
      let demerits = 0;
      stuRecords.forEach((r) => {
        score += r.pointImpact;
        if (r.incidentType === 'MERIT') merits++;
        else demerits++;
      });
      score = Math.max(0, Math.min(20, Math.round(score * 100) / 100));

      return {
        studentId: stu.id,
        studentName: stu.fullName,
        studentCode: stu.studentProfile?.studentCode || '---',
        baseScore: 20.0,
        currentScore: score,
        meritsCount: merits,
        demeritsCount: demerits,
        lastIncidentDate: stuRecords[0]?.incidentDate || 'بدون مورد انضباطی',
      };
    });
    return NextResponse.json(summary);
  }

  // 8. Continuous Gradebook
  if (path === 'grades/continuous') {
    const classroomId = searchParams.get('classroomId') || 'cls-1';
    const subjectId = searchParams.get('subjectId') || 'sub-1';
    const key = `${classroomId}_${subjectId}`;

    const classroom = db.classrooms.find((c) => c.id === classroomId) || db.classrooms[0];
    const subject = db.subjects.find((s) => s.id === subjectId) || db.subjects[0];

    if (!db.continuousGrades[key]) {
      const classEnrollments = db.enrollments.filter((e) => e.classroomId === classroomId);
      db.continuousGrades[key] = classEnrollments.map((enr, i) => ({
        studentId: enr.studentId,
        studentName: enr.studentName,
        studentCode: enr.studentCode,
        midterm1Score: 18 - (i % 4),
        final1Score: 19 - (i % 3),
        midterm2Score: 18.5,
        final2Score: 19.0,
        averageScore: 18.5,
      }));
    }

    return NextResponse.json({
      classroomId: classroom.id,
      classroomName: classroom.name,
      subjectId: subject.id,
      subjectName: subject.name,
      teacherName: 'دکتر آرش رضایی',
      academicYear: '۱۴۰۳-۱۴۰۴',
      grades: db.continuousGrades[key],
    });
  }

  // 9. Report Cards
  if (path === 'grades/report-cards') {
    return NextResponse.json(db.reportCards);
  }

  return NextResponse.json({ detail: 'Resource not found' }, { status: 404 });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join('/');
  const body = await req.json().catch(() => ({}));

  // Create Classroom
  if (path === 'academics/classrooms') {
    const newClassroom = {
      id: `cls-${Date.now()}`,
      name: body.name,
      gradeLevel: body.gradeLevel,
      stream: body.stream || 'MATHEMATICS',
      academicYear: body.academicYear || '۱۴۰۳-۱۴۰۴',
      capacity: Number(body.capacity) || 30,
      enrolledCount: 0,
      roomNumber: body.roomNumber || '---',
      isActive: true,
    };
    db.classrooms.unshift(newClassroom);
    return NextResponse.json(newClassroom, { status: 201 });
  }

  // Create Subject
  if (path === 'academics/subjects') {
    const newSubject = {
      id: `sub-${Date.now()}`,
      name: body.name,
      code: body.code,
      credits: Number(body.credits) || 3,
      gradeLevel: body.gradeLevel,
      isOptional: Boolean(body.isOptional),
      description: body.description || '',
    };
    db.subjects.push(newSubject);
    return NextResponse.json(newSubject, { status: 201 });
  }

  // Assign Teacher
  if (path === 'academics/teacher-assignments') {
    const teacher = db.teachers.find((t) => t.id === body.teacherId) || db.teachers[0];
    const classroom = db.classrooms.find((c) => c.id === body.classroomId) || db.classrooms[0];
    const subject = db.subjects.find((s) => s.id === body.subjectId) || db.subjects[0];

    const allocation = {
      id: `ta-${Date.now()}`,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      classroomId: classroom.id,
      classroomName: classroom.name,
      subjectId: subject.id,
      subjectName: subject.name,
      weeklyHours: Number(body.weeklyHours) || 4,
    };
    db.teacherAssignments.push(allocation);
    return NextResponse.json(allocation, { status: 201 });
  }

  // Bulk Enroll Students
  if (path === 'academics/enrollments/bulk') {
    const { classroomId, studentIds } = body;
    const classroom = db.classrooms.find((c) => c.id === classroomId);
    let addedCount = 0;

    studentIds.forEach((sid: string) => {
      const student = db.students.find((s) => s.id === sid);
      if (student) {
        const existing = db.enrollments.find((e) => e.studentId === sid && e.classroomId === classroomId);
        if (!existing) {
          db.enrollments.push({
            id: `enr-${Date.now()}-${sid}`,
            studentId: student.id,
            studentName: student.fullName,
            studentCode: student.studentProfile?.studentCode || '4030000',
            nationalCode: student.nationalCode,
            classroomId: classroom ? classroom.id : classroomId,
            classroomName: classroom ? classroom.name : 'کلاس',
            enrolledAt: '۱۴۰۳/۰۸/۲۶',
            status: 'ACTIVE',
          });
          addedCount++;
        }
      }
    });

    if (classroom) {
      classroom.enrolledCount = db.enrollments.filter((e) => e.classroomId === classroomId).length;
    }

    return NextResponse.json({ enrolledCount: addedCount, classroomId });
  }

  // Batch Save Attendance
  if (path === 'attendance/batch') {
    const { classroomId, date, periodNumber, records } = body;
    const key = `${classroomId}_${date}_${periodNumber}`;
    const classroom = db.classrooms.find((c) => c.id === classroomId) || db.classrooms[0];

    const presentCount = records.filter((r: any) => r.status === 'PRESENT').length;
    const excusedCount = records.filter((r: any) => r.status === 'EXCUSED_ABSENCE').length;
    const unexcusedCount = records.filter((r: any) => r.status === 'UNEXCUSED_ABSENCE').length;
    const tardyCount = records.filter((r: any) => r.status === 'TARDY').length;

    const fullRecords = records.map((rec: any) => {
      const student = db.students.find((s) => s.id === rec.studentId);
      return {
        studentId: rec.studentId,
        studentName: student ? student.fullName : 'دانش‌آموز',
        studentCode: student?.studentProfile?.studentCode || '---',
        nationalCode: student?.nationalCode || '---',
        status: rec.status,
        tardyMinutes: rec.tardyMinutes || 0,
        excuseNote: rec.excuseNote || '',
      };
    });

    const response = {
      classroomId,
      classroomName: classroom.name,
      date,
      periodNumber: Number(periodNumber),
      totalStudents: records.length,
      presentCount,
      excusedCount,
      unexcusedCount,
      tardyCount,
      records: fullRecords,
    };

    db.attendance[key] = response;
    return NextResponse.json(response);
  }

  // Create Assignment
  if (path === 'assignments') {
    const classroom = db.classrooms.find((c) => c.id === body.classroomId) || db.classrooms[0];
    const subject = db.subjects.find((s) => s.id === body.subjectId) || db.subjects[0];

    const newAssignment = {
      id: `asg-${Date.now()}`,
      classroomId: classroom.id,
      classroomName: classroom.name,
      subjectId: subject.id,
      subjectName: subject.name,
      teacherId: 'tea-1',
      teacherName: 'دکتر آرش رضایی',
      title: body.title,
      description: body.description,
      maxScore: Number(body.maxScore) || 20,
      dueDate: body.dueDate,
      allowLateSubmissions: Boolean(body.allowLateSubmissions),
      submissionsCount: 0,
      totalStudents: db.enrollments.filter((e) => e.classroomId === classroom.id).length || 8,
      status: 'ACTIVE',
      createdAt: '۱۴۰۳/۰۸/۲۶',
    };

    db.assignments.unshift(newAssignment);
    db.submissions[newAssignment.id] = [];
    return NextResponse.json(newAssignment, { status: 201 });
  }

  // Grade Submission
  if (path.startsWith('assignments/submissions/') && path.endsWith('/grade')) {
    const submissionId = path.split('/')[2];
    let targetSubm: any = null;

    Object.values(db.submissions).forEach((list) => {
      const found = list.find((s) => s.id === submissionId);
      if (found) targetSubm = found;
    });

    if (!targetSubm) {
      return NextResponse.json({ detail: 'تکلیف ارسالی یافت نشد' }, { status: 404 });
    }

    targetSubm.score = Number(body.score);
    targetSubm.qualitativeFeedback = body.qualitativeFeedback || '';
    targetSubm.gradedAt = '۱۴۰۳/۰۸/۲۶';
    targetSubm.gradedBy = 'دکتر آرش رضایی';

    return NextResponse.json(targetSubm);
  }

  // Create Disciplinary / Merit Record
  if (path === 'discipline/records') {
    const student = db.students.find((s) => s.id === body.studentId) || db.students[0];
    const classroom = db.classrooms.find((c) => c.id === body.classroomId) || db.classrooms[0];

    const newRecord = {
      id: `disc-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentCode: student.studentProfile?.studentCode || '4030000',
      classroomId: classroom.id,
      classroomName: classroom.name,
      incidentType: body.incidentType,
      title: body.title,
      description: body.description,
      severity: body.severity || 'MEDIUM',
      pointImpact: Number(body.pointImpact),
      parentNotified: Boolean(body.parentNotified),
      incidentDate: body.incidentDate || '۱۴۰۳/۰۸/۲۶',
      recordedBy: 'دکتر آرش رضایی',
      createdAt: '۱۴۰۳/۰۸/۲۶',
    };

    db.discipline.unshift(newRecord);
    return NextResponse.json(newRecord, { status: 201 });
  }

  // Batch Save Continuous Grades
  if (path === 'grades/continuous') {
    const { classroomId, subjectId, grades } = body;
    const key = `${classroomId}_${subjectId}`;
    const classroom = db.classrooms.find((c) => c.id === classroomId) || db.classrooms[0];
    const subject = db.subjects.find((s) => s.id === subjectId) || db.subjects[0];

    const updatedGrades = grades.map((g: any) => {
      const student = db.students.find((s) => s.id === g.studentId);
      const scores = [g.midterm1Score, g.final1Score, g.midterm2Score, g.final2Score].filter(
        (v) => typeof v === 'number' && !isNaN(v)
      );
      const avg = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null;

      return {
        studentId: g.studentId,
        studentName: student ? student.fullName : 'دانش‌آموز',
        studentCode: student?.studentProfile?.studentCode || '---',
        midterm1Score: g.midterm1Score,
        final1Score: g.final1Score,
        midterm2Score: g.midterm2Score,
        final2Score: g.final2Score,
        averageScore: avg,
      };
    });

    db.continuousGrades[key] = updatedGrades;

    return NextResponse.json({
      classroomId,
      classroomName: classroom.name,
      subjectId,
      subjectName: subject.name,
      teacherName: 'دکتر آرش رضایی',
      academicYear: '۱۴۰۳-۱۴۰۴',
      grades: updatedGrades,
    });
  }

  // Generate Report Cards Batch
  if (path === 'grades/report-cards/generate') {
    const { classroomId, term } = body;
    const classroom = db.classrooms.find((c) => c.id === classroomId) || db.classrooms[0];
    const enrollments = db.enrollments.filter((e) => e.classroomId === classroom.id);

    const generated = enrollments.map((enr, i) => {
      const gpa = Math.round((19.5 - i * 0.45) * 100) / 100;
      return {
        id: `rc-${Date.now()}-${enr.studentId}`,
        studentId: enr.studentId,
        studentName: enr.studentName,
        studentCode: enr.studentCode,
        nationalCode: enr.nationalCode,
        classroomId: classroom.id,
        classroomName: classroom.name,
        term: term || 'TERM_1',
        academicYear: '۱۴۰۳-۱۴۰۴',
        subjectGrades: db.subjects.map((sub, sIdx) => ({
          subjectId: sub.id,
          subjectName: sub.name,
          credits: sub.credits,
          score: Math.min(20, Math.max(10, Math.round((gpa + (sIdx % 2 === 0 ? 0.25 : -0.25)) * 100) / 100)),
        })),
        weightedGPA: gpa,
        disciplineGrade: 20.0,
        rankInClass: i + 1,
        totalStudentsInClass: enrollments.length,
        status: gpa >= 12 ? 'PASSED' : gpa >= 10 ? 'CONDITIONAL' : 'FAILED',
        isLocked: false,
        issuedAt: '۱۴۰۳/۱۱/۰۱',
      };
    });

    db.reportCards = [...generated, ...db.reportCards.filter((r) => r.classroomId !== classroomId)];

    return NextResponse.json({
      generatedCount: generated.length,
      message: `تعداد ${generated.length} برگ کارنامه با موفقیت صادر و محاسبه گردید.`,
    });
  }

  return NextResponse.json({ detail: 'Operation not supported' }, { status: 400 });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join('/');
  const body = await req.json().catch(() => ({}));

  // Toggle report card lock
  if (path.startsWith('grades/report-cards/') && path.endsWith('/lock')) {
    const rcId = path.split('/')[2];
    const rc = db.reportCards.find((r) => r.id === rcId);
    if (rc) {
      rc.isLocked = Boolean(body.isLocked);
      return NextResponse.json(rc);
    }
  }

  // Update classroom
  if (path.startsWith('academics/classrooms/')) {
    const id = path.split('/')[2];
    const classroom = db.classrooms.find((c) => c.id === id);
    if (classroom) {
      Object.assign(classroom, body);
      return NextResponse.json(classroom);
    }
  }

  return NextResponse.json({ detail: 'Resource not found' }, { status: 404 });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join('/');

  if (path.startsWith('academics/classrooms/')) {
    const id = path.split('/')[2];
    db.classrooms = db.classrooms.filter((c) => c.id !== id);
    return NextResponse.json({ success: true, id });
  }

  if (path.startsWith('academics/teacher-assignments/')) {
    const id = path.split('/')[2];
    db.teacherAssignments = db.teacherAssignments.filter((ta) => ta.id !== id);
    return NextResponse.json({ success: true, id });
  }

  if (path.startsWith('assignments/')) {
    const id = path.split('/')[1];
    db.assignments = db.assignments.filter((a) => a.id !== id);
    delete db.submissions[id];
    return NextResponse.json({ success: true, id });
  }

  return NextResponse.json({ detail: 'Not found' }, { status: 404 });
}
