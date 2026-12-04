// ============================================================================
// CorecesCake Bakery - Validation Utilities
// ============================================================================

import { ENV } from '@/constants/config';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface ValidationRule<T> {
  validate: (value: T) => boolean;
  message: string;
}

export interface FieldValidation<T> {
  value: T;
  rules: ValidationRule<T>[];
}

export interface FormValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

// -----------------------------------------------------------------------------
// Basic Validators
// -----------------------------------------------------------------------------

export function required(value: unknown): ValidationResult {
  if (value === null || value === undefined || value === '') {
    return { valid: false, error: 'This field is required' };
  }
  if (typeof value === 'string' && value.trim() === '') {
    return { valid: false, error: 'This field is required' };
  }
  if (Array.isArray(value) && value.length === 0) {
    return { valid: false, error: 'At least one item is required' };
  }
  return { valid: true };
}

export function minLength(min: number): ValidationRule<string> {
  return {
    validate: (value) => value.length >= min,
    message: `Must be at least ${min} characters`,
  };
}

export function maxLength(max: number): ValidationRule<string> {
  return {
    validate: (value) => value.length <= max,
    message: `Must be no more than ${max} characters`,
  };
}

export function minValue(min: number): ValidationRule<number> {
  return {
    validate: (value) => value >= min,
    message: `Must be at least ${min}`,
  };
}

export function maxValue(max: number): ValidationRule<number> {
  return {
    validate: (value) => value <= max,
    message: `Must be no more than ${max}`,
  };
}

export function pattern(regex: RegExp, message = 'Invalid format'): ValidationRule<string> {
  return {
    validate: (value) => regex.test(value),
    message,
  };
}

export function email(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'Email is required' };
  if (!ENV.REGEX.EMAIL.test(value)) {
    return { valid: false, error: 'Invalid email format' };
  }
  return { valid: true };
}

export function phone(value: string, countryCode = 'PH'): ValidationResult {
  if (!value) return { valid: false, error: 'Phone number is required' };

  let regex: RegExp;
  switch (countryCode) {
    case 'PH':
      regex = ENV.REGEX.PHONE_PH;
      break;
    case 'US':
      regex = /^(\+1|1)?[2-9]\d{2}[2-9]\d{6}$/;
      break;
    default:
      regex = /^\+?[1-9]\d{1,14}$/;
  }

  if (!regex.test(value.replace(/\s/g, ''))) {
    return { valid: false, error: 'Invalid phone number format' };
  }
  return { valid: true };
}

export function url(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'URL is required' };
  try {
    new URL(value);
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export function strongPassword(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'Password is required' };
  if (value.length < ENV.VALIDATION.MIN_PASSWORD_LENGTH) {
    return { valid: false, error: `Password must be at least ${ENV.VALIDATION.MIN_PASSWORD_LENGTH} characters` };
  }
  if (!ENV.REGEX.PASSWORD_STRONG.test(value)) {
    return {
      valid: false,
      error: 'Password must contain uppercase, lowercase, number, and special character',
    };
  }
  return { valid: true };
}

export function username(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'Username is required' };
  if (value.length < ENV.VALIDATION.USERNAME_MIN_LENGTH) {
    return { valid: false, error: `Username must be at least ${ENV.VALIDATION.USERNAME_MIN_LENGTH} characters` };
  }
  if (value.length > ENV.VALIDATION.USERNAME_MAX_LENGTH) {
    return { valid: false, error: `Username must be no more than ${ENV.VALIDATION.USERNAME_MAX_LENGTH} characters` };
  }
  if (!ENV.REGEX.USERNAME.test(value)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
  }
  return { valid: true };
}

export function zipCode(value: string, countryCode = 'PH'): ValidationResult {
  if (!value) return { valid: false, error: 'ZIP code is required' };

  let regex: RegExp;
  switch (countryCode) {
    case 'PH':
      regex = ENV.REGEX.PH_ZIP;
      break;
    case 'US':
      regex = /^\d{5}(-\d{4})?$/;
      break;
    default:
      regex = /^\d{4,10}$/;
  }

  if (!regex.test(value)) {
    return { valid: false, error: 'Invalid ZIP code format' };
  }
  return { valid: true };
}

export function creditCard(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'Card number is required' };
  const cleaned = value.replace(/\s/g, '');
  if (!/^\d{13,19}$/.test(cleaned)) {
    return { valid: false, error: 'Invalid card number' };
  }
  // Luhn algorithm
  let sum = 0;
  let isEven = false;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i], 10);
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    isEven = !isEven;
  }
  if (sum % 10 !== 0) {
    return { valid: false, error: 'Invalid card number' };
  }
  return { valid: true };
}

export function cardExpiry(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'Expiry date is required' };
  if (!/^\d{2}\/\d{2}$/.test(value)) {
    return { valid: false, error: 'Invalid format (MM/YY)' };
  }
  const [month, year] = value.split('/').map(Number);
  if (month < 1 || month > 12) {
    return { valid: false, error: 'Invalid month' };
  }
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { valid: false, error: 'Card has expired' };
  }
  return { valid: true };
}

export function cvv(value: string): ValidationResult {
  if (!value) return { valid: false, error: 'CVV is required' };
  if (!/^\d{3,4}$/.test(value)) {
    return { valid: false, error: 'Invalid CVV' };
  }
  return { valid: true };
}

// -----------------------------------------------------------------------------
// Date Validators
// -----------------------------------------------------------------------------

export function isValidDate(value: string | Date): boolean {
  const date = value instanceof Date ? value : new Date(value);
  return !isNaN(date.getTime());
}

export function isFutureDate(value: string | Date): ValidationResult {
  const date = value instanceof Date ? value : new Date(value);
  if (!isValidDate(date)) {
    return { valid: false, error: 'Invalid date' };
  }
  if (date <= new Date()) {
    return { valid: false, error: 'Date must be in the future' };
  }
  return { valid: true };
}

export function isPastDate(value: string | Date): ValidationResult {
  const date = value instanceof Date ? value : new Date(value);
  if (!isValidDate(date)) {
    return { valid: false, error: 'Invalid date' };
  }
  if (date >= new Date()) {
    return { valid: false, error: 'Date must be in the past' };
  }
  return { valid: true };
}

export function dateRange(start: string | Date, end: string | Date): ValidationResult {
  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return { valid: false, error: 'Invalid date range' };
  }
  if (startDate >= endDate) {
    return { valid: false, error: 'Start date must be before end date' };
  }
  return { valid: true };
}

export function minAge(dateOfBirth: string | Date, minAge: number): ValidationResult {
  const dob = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth);
  if (!isValidDate(dob)) {
    return { valid: false, error: 'Invalid date of birth' };
  }
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  if (age < minAge) {
    return { valid: false, error: `Must be at least ${minAge} years old` };
  }
  return { valid: true };
}

// -----------------------------------------------------------------------------
// File Validators
// -----------------------------------------------------------------------------

export function fileSize(file: File, maxSize: number = ENV.MAX_FILE_SIZE): ValidationResult {
  if (file.size > maxSize) {
    return { valid: false, error: `File size must be less than ${formatFileSize(maxSize)}` };
  }
  return { valid: true };
}

export function fileType(file: File, allowedTypes: readonly string[] = ENV.ALLOWED_FILE_TYPES): ValidationResult {
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: `File type not allowed. Allowed: ${allowedTypes.join(', ')}` };
  }
  return { valid: true };
}

export function fileExtension(file: File, allowedExtensions: readonly string[] = ENV.ALLOWED_FILE_EXTENSIONS): ValidationResult {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return { valid: false, error: `File extension not allowed. Allowed: ${allowedExtensions.join(', ')}` };
  }
  return { valid: true };
}

export function imageDimensions(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<ValidationResult> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.width > maxWidth || img.height > maxHeight) {
        resolve({ valid: false, error: `Image dimensions must be ${maxWidth}x${maxHeight} or smaller` });
      } else {
        resolve({ valid: true });
      }
    };
    img.onerror = () => resolve({ valid: false, error: 'Invalid image file' });
    img.src = URL.createObjectURL(file);
  });
}

// -----------------------------------------------------------------------------
// Composite Validators
// -----------------------------------------------------------------------------

export function validateField<T>(field: FieldValidation<T>): ValidationResult {
  for (const rule of field.rules) {
    const result = rule.validate(field.value);
    if (!result) {
      return { valid: false, error: rule.message };
    }
  }
  return { valid: true };
}

export function validateForm<T extends Record<string, unknown>>(
  fields: Record<keyof T, FieldValidation<T[keyof T]>>
): FormValidationResult {
  const errors: Record<string, string> = {};
  let isValid = true;

  for (const [key, field] of Object.entries(fields)) {
    const result = validateField(field);
    if (!result.valid) {
      errors[key] = result.error!;
      isValid = false;
    }
  }

  return { isValid, errors };
}

export function createValidator<T>(rules: ValidationRule<T>[]) {
  return (value: T): ValidationResult => {
    for (const rule of rules) {
      if (!rule.validate(value)) {
        return { valid: false, error: rule.message };
      }
    }
    return { valid: true };
  };
}

// -----------------------------------------------------------------------------
// Pre-built Validators
// -----------------------------------------------------------------------------

export const validators = {
  required: createValidator([{ validate: (v: unknown) => required(v).valid, message: 'This field is required' }]),
  email: createValidator([{ validate: (v: string) => email(v).valid, message: 'Invalid email' }]),
  phone: createValidator([{ validate: (v: string) => phone(v).valid, message: 'Invalid phone' }]),
  username: createValidator([{ validate: (v: string) => username(v).valid, message: 'Invalid username' }]),
  strongPassword: createValidator([{ validate: (v: string) => strongPassword(v).valid, message: 'Weak password' }]),
  url: createValidator([{ validate: (v: string) => url(v).valid, message: 'Invalid URL' }]),
  creditCard: createValidator([{ validate: (v: string) => creditCard(v).valid, message: 'Invalid card' }]),
  zipCode: createValidator([{ validate: (v: string) => zipCode(v).valid, message: 'Invalid ZIP' }]),
};

// -----------------------------------------------------------------------------
// Utility function for formatFileSize (needed by fileSize validator)
// -----------------------------------------------------------------------------

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}