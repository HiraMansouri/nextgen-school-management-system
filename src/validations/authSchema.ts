/**
 * NextGen School Management Platform - Auth Validation Schemas (Yup)
 * Implements strict Iranian National Code (Modulus 11) algorithm,
 * Iranian mobile phone regex (+98 / 09), and password security constraints.
 */

import * as Yup from 'yup';

/**
 * Validates Iranian 10-digit National Code (کد ملی) using standard Modulus-11 checksum.
 * Rejects repeated sequential digits (e.g. 0000000000, 1111111111).
 */
export function validateIranianNationalCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;

  // Clean Persian / Arabic digits to English digits
  const normalized = normalizePersianDigits(code.trim());

  if (!/^\d{10}$/.test(normalized)) {
    return false;
  }

  // Reject identical 10-digit series
  const forbiddenPatterns = [
    '0000000000',
    '1111111111',
    '2222222222',
    '3333333333',
    '4444444444',
    '5555555555',
    '6666666666',
    '7777777777',
    '8888888888',
    '9999999999',
  ];
  if (forbiddenPatterns.includes(normalized)) {
    return false;
  }

  const checkDigit = parseInt(normalized.charAt(9), 10);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(normalized.charAt(i), 10) * (10 - i);
  }

  const remainder = sum % 11;
  if (remainder < 2) {
    return checkDigit === remainder;
  } else {
    return checkDigit === 11 - remainder;
  }
}

/**
 * Validates Iranian Mobile Phone numbers (09xxxxxxxxx or +989xxxxxxxxx).
 */
export function validateIranianPhoneNumber(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  const normalized = normalizePersianDigits(phone.trim());
  return /^(09\d{9}|\+989\d{9}|00989\d{9})$/.test(normalized);
}

/**
 * Normalizes Persian and Arabic numerals to standard Latin digits.
 */
export function normalizePersianDigits(input: string): string {
  if (!input) return '';
  return input
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1584));
}

export type IdentifierType = 'NATIONAL_CODE' | 'PHONE_NUMBER' | 'UNKNOWN';

/**
 * Detects the input type in real time for dynamic UI feedback.
 */
export function detectIdentifierType(input: string): IdentifierType {
  const normalized = normalizePersianDigits(input.trim());
  if (!normalized) return 'UNKNOWN';

  if (/^(09|\+989|00989)/.test(normalized)) {
    return 'PHONE_NUMBER';
  }
  if (/^\d{1,10}$/.test(normalized) && normalized.length === 10) {
    return 'NATIONAL_CODE';
  }
  if (/^\d+$/.test(normalized)) {
    return 'NATIONAL_CODE';
  }
  return 'UNKNOWN';
}

/**
 * Formik Login Yup Validation Schema
 */
export const loginValidationSchema = Yup.object().shape({
  identifier: Yup.string()
    .required('لطفاً کد ملی یا شماره موبایل خود را وارد نمایید.')
    .test(
      'is-valid-identifier',
      'کد ملی وارد شده نامعتبر است یا فرمت شماره موبایل صحیح نمی‌باشد (مثال: ۰۹۱۲۳۴۵۶۷۸۹).',
      (value) => {
        if (!value) return false;
        const normalized = normalizePersianDigits(value.trim());

        // Check if phone number
        if (normalized.startsWith('09') || normalized.startsWith('+989') || normalized.startsWith('00989')) {
          return validateIranianPhoneNumber(normalized);
        }

        // Check if national code
        if (/^\d{10}$/.test(normalized)) {
          return validateIranianNationalCode(normalized);
        }

        return false;
      }
    ),
  password: Yup.string()
    .required('لطفاً رمز عبور خود را وارد نمایید.')
    .min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد.'),
});

export type LoginFormValues = Yup.InferType<typeof loginValidationSchema>;
