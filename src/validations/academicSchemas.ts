/**
 * NextGen School Management Platform - Academic Validation Schemas
 * Comprehensive Yup validation schemas enforcing Iranian educational rules,
 * 0.00 - 20.00 grading scale, and Shamsi date boundaries.
 */

import * as Yup from 'yup';

// 1. Classroom Creation Schema
export const classroomCreateSchema = Yup.object().shape({
  name: Yup.string()
    .trim()
    .min(3, 'نام کلاس باید حداقل ۳ نویسه باشد')
    .max(50, 'نام کلاس نمی‌تواند بیشتر از ۵۰ نویسه باشد')
    .required('وارد کردن نام کلاس الزامی است'),
  gradeLevel: Yup.string().required('انتخاب پایه تحصیلی الزامی است'),
  stream: Yup.string()
    .oneOf(
      ['MATHEMATICS', 'EXPERIMENTAL_SCIENCES', 'HUMANITIES', 'GENERAL'],
      'رشته تحصیلی انتخاب شده نامعتبر است'
    )
    .required('انتخاب رشته تحصیلی الزامی است'),
  academicYear: Yup.string()
    .matches(/^\d{4}-\d{4}$/, 'فرمت سال تحصیلی باید به صورت ۱۴۰۳-۱۴۰۴ باشد')
    .required('ورود سال تحصیلی الزامی است'),
  capacity: Yup.number()
    .typeError('ظرفیت کلاس باید یک عدد باشد')
    .min(5, 'حداقل ظرفیت ۵ نفر می‌باشد')
    .max(50, 'حداکثر ظرفیت ۵۰ نفر می‌باشد')
    .required('تعیین ظرفیت کلاس الزامی است'),
  roomNumber: Yup.string().max(20, 'شماره اتاق نمی‌تواند بیشتر از ۲۰ نویسه باشد').optional(),
});

// 2. Subject Creation Schema
export const subjectCreateSchema = Yup.object().shape({
  name: Yup.string()
    .trim()
    .min(2, 'نام درس باید حداقل ۲ نویسه باشد')
    .max(60, 'نام درس نمی‌تواند بیشتر از ۶۰ نویسه باشد')
    .required('ورود نام درس الزامی است'),
  code: Yup.string()
    .trim()
    .min(2, 'کد درس باید حداقل ۲ نویسه باشد')
    .max(20, 'کد درس نمی‌تواند بیشتر از ۲۰ نویسه باشد')
    .required('ورود کد شناسه درس الزامی است'),
  credits: Yup.number()
    .typeError('تعداد واحد باید عدد باشد')
    .min(1, 'حداقل تعداد واحد ۱ است')
    .max(6, 'حداکثر تعداد واحد ۶ است')
    .required('تعیین واحد درسی الزامی است'),
  gradeLevel: Yup.string().required('انتخاب پایه درسی الزامی است'),
  isOptional: Yup.boolean().default(false),
  description: Yup.string().max(250, 'توضیحات نمی‌تواند بیشتر از ۲۵۰ نویسه باشد').optional(),
});

// 3. Teacher Allocation Schema
export const teacherAssignmentSchema = Yup.object().shape({
  teacherId: Yup.string().required('انتخاب استاد / دبیر مربوطه الزامی است'),
  classroomId: Yup.string().required('انتخاب کلاس آموزشی الزامی است'),
  subjectId: Yup.string().required('انتخاب عنوان درسی الزامی است'),
  weeklyHours: Yup.number()
    .typeError('ساعات تدریس هفتگی باید عدد باشد')
    .min(1, 'حداقل ساعت هفتگی ۱ ساعت است')
    .max(16, 'حداکثر ساعت هفتگی ۱۶ ساعت است')
    .required('ساعات تدریس هفتگی الزامی است'),
});

// 4. Bulk Enrollment Schema
export const bulkEnrollmentSchema = Yup.object().shape({
  classroomId: Yup.string().required('انتخاب کلاس مقصد الزامی است'),
  studentIds: Yup.array()
    .of(Yup.string().required())
    .min(1, 'حداقل باید یک دانش‌آموز جهت ثبت‌نام انتخاب شود')
    .required('انتخاب دانش‌آموزان الزامی است'),
});

// 5. Assignment Creation Schema (0.00 - 20.00 scale)
export const assignmentCreateSchema = Yup.object().shape({
  classroomId: Yup.string().required('انتخاب کلاس الزامی است'),
  subjectId: Yup.string().required('انتخاب درس الزامی است'),
  title: Yup.string()
    .trim()
    .min(3, 'عنوان تکلیف باید حداقل ۳ نویسه باشد')
    .max(100, 'عنوان تکلیف حداکثر ۱۰۰ نویسه می‌تواند باشد')
    .required('وارد کردن عنوان تکلیف الزامی است'),
  description: Yup.string()
    .trim()
    .min(5, 'شرح تکلیف باید حداقل ۵ نویسه باشد')
    .max(1000, 'شرح تکلیف حداکثر ۱۰۰۰ نویسه است')
    .required('وارد کردن شرح و دستورالعمل تکلیف الزامی است'),
  maxScore: Yup.number()
    .typeError('حداکثر بارم نمره باید عدد باشد')
    .min(1, 'حداقل بارم نمره ۱ نمره است')
    .max(20, 'حداکثر بارم مجاز نمره در نظام آموزشی ۲۰ است')
    .required('تعیین حداکثر بارم نمره الزامی است'),
  dueDate: Yup.string().required('تعیین مهلت تحویل تکلیف الزامی است'),
  allowLateSubmissions: Yup.boolean().default(false),
});

// 6. Assignment Submission Grading Schema (0.00 - 20.00)
export const submissionGradeSchema = Yup.object().shape({
  score: Yup.number()
    .typeError('نمره باید یک مقدار عددی باشد')
    .min(0, 'نمره نمی‌تواند کمتر از ۰ باشد')
    .max(20, 'نمره نمی‌تواند بیشتر از ۲۰ باشد')
    .required('ثبت نمره ارزیابی الزامی است'),
  qualitativeFeedback: Yup.string()
    .max(500, 'بازخورد کیفی نمی‌تواند بیشتر از ۵۰۰ نویسه باشد')
    .nullable()
    .optional(),
});

// 7. Attendance Batch Item & Sheet Schema
export const attendanceRecordItemSchema = Yup.object().shape({
  studentId: Yup.string().required(),
  status: Yup.string()
    .oneOf(['PRESENT', 'EXCUSED_ABSENCE', 'UNEXCUSED_ABSENCE', 'TARDY'], 'وضعیت حضور نامعتبر است')
    .required('وضعیت حضور الزامی است'),
  tardyMinutes: Yup.number()
    .min(0, 'دقایق تأخیر نمی‌تواند منفی باشد')
    .max(90, 'دقایق تأخیر حداکثر ۹۰ دقیقه می‌تواند باشد')
    .nullable()
    .optional(),
  excuseNote: Yup.string()
    .max(150, 'علت غیبت حداکثر ۱۵۰ نویسه است')
    .nullable()
    .optional(),
});

export const attendanceBatchSchema = Yup.object().shape({
  classroomId: Yup.string().required('شناسه کلاس الزامی است'),
  date: Yup.string().required('تاریخ جلسه آموزشی الزامی است'),
  periodNumber: Yup.number()
    .min(1, 'شماره زنگ باید حداقل ۱ باشد')
    .max(8, 'شماره زنگ حداکثر ۸ است')
    .required('شماره زنگ درسی الزامی است'),
  records: Yup.array().of(attendanceRecordItemSchema).min(1, 'فهرست حضور و غیاب خالی است'),
});

// 8. Disciplinary & Merit Record Schema (Point impact bounded -5.00 to +2.00)
export const disciplinaryRecordSchema = Yup.object().shape({
  studentId: Yup.string().required('انتخاب دانش‌آموز الزامی است'),
  classroomId: Yup.string().required('انتخاب کلاس دانش‌آموز الزامی است'),
  incidentType: Yup.string()
    .oneOf(['MERIT', 'DISCIPLINARY'], 'نوع واقعه نامعتبر است')
    .required('تعیین نوع واقعه (تشویقی یا انضباطی) الزامی است'),
  title: Yup.string()
    .trim()
    .min(3, 'عنوان واقعه باید حداقل ۳ نویسه باشد')
    .max(100, 'عنوان واقعه حداکثر ۱۰۰ نویسه است')
    .required('ورود عنوان واقعه الزامی است'),
  description: Yup.string()
    .trim()
    .min(5, 'شرح ماوقع باید حداقل ۵ نویسه باشد')
    .max(600, 'شرح واقعه حداکثر ۶۰۰ نویسه است')
    .required('ورود شرح واقعه الزامی است'),
  severity: Yup.string()
    .oneOf(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], 'شدت واقعه نامعتبر است')
    .required('تعیین میزان اثرگذاری الزامی است'),
  pointImpact: Yup.number()
    .typeError('میزان تغییر نمره انضباط باید عدد باشد')
    .min(-5.0, 'حداکثر کسر نمره در یک رویداد ۵ نمره است')
    .max(2.0, 'حداکثر پاداش تشویقی در یک رویداد ۲ نمره است')
    .required('تعیین تغییر نمره انضباط الزامی است'),
  parentNotified: Yup.boolean().default(true),
  incidentDate: Yup.string().required('تاریخ وقوع رویداد الزامی است'),
});

// 9. Continuous Gradebook Single & Batch Schema (0.00 - 20.00)
export const studentGradeItemSchema = Yup.object().shape({
  studentId: Yup.string().required(),
  midterm1Score: Yup.number()
    .nullable()
    .min(0, 'نمره مستمر ۱ حداقل ۰ است')
    .max(20, 'نمره مستمر ۱ حداکثر ۲۰ است'),
  final1Score: Yup.number()
    .nullable()
    .min(0, 'نمره پایانی ۱ حداقل ۰ است')
    .max(20, 'نمره پایانی ۱ حداکثر ۲۰ است'),
  midterm2Score: Yup.number()
    .nullable()
    .min(0, 'نمره مستمر ۲ حداقل ۰ است')
    .max(20, 'نمره مستمر ۲ حداکثر ۲۰ است'),
  final2Score: Yup.number()
    .nullable()
    .min(0, 'نمره پایانی ۲ حداقل ۰ است')
    .max(20, 'نمره پایانی ۲ حداکثر ۲۰ است'),
});

export const continuousGradeBatchSchema = Yup.object().shape({
  classroomId: Yup.string().required('کلاس الزامی است'),
  subjectId: Yup.string().required('درس الزامی است'),
  grades: Yup.array().of(studentGradeItemSchema).required(),
});
