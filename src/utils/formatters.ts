// ============================================================================
// CorecesCake Bakery - Data Formatting Utilities
// ============================================================================

import { ENV } from '@/constants/config';

// -----------------------------------------------------------------------------
// Currency Formatting
// -----------------------------------------------------------------------------

export interface CurrencyFormatOptions {
  currency?: string;
  locale?: string;
  showSymbol?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  compact?: boolean;
}

export function formatCurrency(
  amount: number,
  options: CurrencyFormatOptions = {}
): string {
  const {
    currency = ENV.CURRENCY_CODE,
    locale = ENV.CURRENCY_LOCALE,
    showSymbol = true,
    minimumFractionDigits = ENV.CURRENCY_DECIMAL_PLACES,
    maximumFractionDigits = ENV.CURRENCY_DECIMAL_PLACES,
    compact = false,
  } = options;

  const formatter = new Intl.NumberFormat(locale, {
    style: showSymbol ? 'currency' : 'decimal',
    currency: showSymbol ? currency : undefined,
    minimumFractionDigits,
    maximumFractionDigits,
    notation: compact ? 'compact' : 'standard',
    compactDisplay: compact ? 'short' : undefined,
  });

  return formatter.format(amount);
}

export function formatCurrencyRaw(
  amount: number,
  options: Omit<CurrencyFormatOptions, 'compact'> = {}
): string {
  return formatCurrency(amount, { ...options, compact: false });
}

export function formatCurrencyCompact(
  amount: number,
  options: Omit<CurrencyFormatOptions, 'compact'> = {}
): string {
  return formatCurrency(amount, { ...options, compact: true });
}

export function formatPrice(amount: number): string {
  // Amount is in cents (e.g., 15000 = 150.00 PHP)
  return formatCurrency(amount / 100);
}

export function formatPriceCompact(amount: number): string {
  return formatCurrencyCompact(amount / 100);
}

// -----------------------------------------------------------------------------
// Number Formatting
// -----------------------------------------------------------------------------

export interface NumberFormatOptions extends Intl.NumberFormatOptions {
  locale?: string;
}

export function formatNumber(
  value: number,
  options: NumberFormatOptions = {}
): string {
  const { locale = ENV.CURRENCY_LOCALE, ...intlOptions } = options;
  return new Intl.NumberFormat(locale, intlOptions).format(value);
}

export function formatCompactNumber(value: number, locale = ENV.CURRENCY_LOCALE): string {
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(value);
}

export function formatPercentage(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatRatio(numerator: number, denominator: number, decimals = 1): string {
  if (denominator === 0) return '0%';
  return formatPercentage((numerator / denominator) * 100, decimals);
}

// -----------------------------------------------------------------------------
// Date/Time Formatting
// -----------------------------------------------------------------------------

export interface DateFormatOptions {
  format?: 'short' | 'medium' | 'long' | 'full' | 'iso' | 'time' | 'datetime';
  locale?: string;
  timeZone?: string;
  dateStyle?: 'full' | 'long' | 'medium' | 'short';
  timeStyle?: 'full' | 'long' | 'medium' | 'short';
}

export function formatDate(
  dateString: string | Date,
  options: DateFormatOptions = {}
): string {
  const {
    format = 'medium',
    locale = ENV.CURRENCY_LOCALE,
    timeZone = 'Asia/Manila',
  } = options;

  const date = dateString instanceof Date ? dateString : new Date(dateString);

  if (isNaN(date.getTime())) return 'Invalid Date';

  const formatOptions: Intl.DateTimeFormatOptions = { timeZone };

  switch (format) {
    case 'short':
      Object.assign(formatOptions, { month: 'short', day: 'numeric', year: '2-digit' });
      break;
    case 'medium':
      Object.assign(formatOptions, { month: 'short', day: 'numeric', year: 'numeric' });
      break;
    case 'long':
      Object.assign(formatOptions, { month: 'long', day: 'numeric', year: 'numeric' });
      break;
    case 'full':
      Object.assign(formatOptions, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      break;
    case 'iso':
      return date.toISOString().split('T')[0];
    case 'time':
      Object.assign(formatOptions, { hour: '2-digit', minute: '2-digit' });
      break;
    case 'datetime':
      Object.assign(formatOptions, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      break;
  }

  return new Intl.DateTimeFormat(locale, formatOptions).format(date);
}

export function formatDateTime(
  dateString: string | Date,
  options: Omit<DateFormatOptions, 'format'> = {}
): string {
  return formatDate(dateString, { ...options, format: 'datetime' });
}

export function formatTime(
  dateString: string | Date,
  options: Omit<DateFormatOptions, 'format'> = {}
): string {
  return formatDate(dateString, { ...options, format: 'time' });
}

export function formatRelativeTime(dateString: string | Date): string {
  const date = dateString instanceof Date ? dateString : new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const absDiffMs = Math.abs(diffMs);
  const diffMins = Math.floor(absDiffMs / 60000);
  const diffHours = Math.floor(absDiffMs / 3600000);
  const diffDays = Math.floor(absDiffMs / 86400000);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  const isPast = diffMs > 0;
  const suffix = isPast ? 'ago' : 'from now';

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ${suffix}`;
  if (diffHours < 24) return `${diffHours}h ${suffix}`;
  if (diffDays < 7) return `${diffDays}d ${suffix}`;
  if (diffWeeks < 4) return `${diffWeeks}w ${suffix}`;
  if (diffMonths < 12) return `${diffMonths}mo ${suffix}`;
  return `${diffYears}y ${suffix}`;
}

export function formatTimeSlot(timeStr: string): string {
  if (timeStr.includes('-')) {
    const [start, end] = timeStr.split('-');
    return `${formatSingleTime(start)} - ${formatSingleTime(end)}`;
  }
  return formatSingleTime(timeStr);
}

function formatSingleTime(value: string): string {
  const [hours, minutes] = value.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return value;

  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

export function parseTimeSlot(timeStr: string): { start: string; end: string } | null {
  if (!timeStr.includes('-')) return null;
  const [start, end] = timeStr.split('-');
  return { start, end };
}

// -----------------------------------------------------------------------------
// String Formatting
// -----------------------------------------------------------------------------

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, maxLength: number, suffix = '...'): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - suffix.length) + suffix;
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

export function titleCase(text: string): string {
  return text.replace(/\w\S*/g, (word) => capitalize(word));
}

export function camelCase(text: string): string {
  return text
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
      index === 0 ? word.toLowerCase() : word.toUpperCase()
    )
    .replace(/\s+/g, '');
}

export function kebabCase(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

export function snakeCase(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function generateId(prefix = '', length = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = prefix;
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateOrderId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD-${timestamp}${random}`;
}

export function generateTrackingNumber(): string {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const random = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `TRK-${dateStr}-${random}`;
}

// -----------------------------------------------------------------------------
// File Size Formatting
// -----------------------------------------------------------------------------

export function formatFileSize(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

// -----------------------------------------------------------------------------
// Phone Number Formatting
// -----------------------------------------------------------------------------

export function formatPhoneNumber(phone: string, format: 'PH' | 'US' | 'INTL' = 'PH'): string {
  const cleaned = phone.replace(/\D/g, '');

  switch (format) {
    case 'PH':
      if (cleaned.startsWith('63')) {
        return `+63 ${cleaned.slice(2, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
      }
      if (cleaned.startsWith('0')) {
        return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
      }
      return phone;
    case 'US':
      if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
      }
      return phone;
    case 'INTL':
      if (cleaned.startsWith('1') && cleaned.length === 11) {
        return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
      }
      return `+${cleaned}`;
    default:
      return phone;
  }
}

// -----------------------------------------------------------------------------
// Address Formatting
// -----------------------------------------------------------------------------

export function formatAddress(address: {
  street?: string;
  city?: string;
  province?: string;
  zipCode?: string;
  country?: string;
}): string {
  const parts = [
    address.street,
    address.city,
    address.province,
    address.zipCode,
    address.country,
  ].filter(Boolean);
  return parts.join(', ');
}

// -----------------------------------------------------------------------------
// Name Formatting
// -----------------------------------------------------------------------------

export function formatName(
  firstName: string,
  lastName: string,
  format: 'full' | 'first-last' | 'last-first' | 'initials' = 'full'
): string {
  switch (format) {
    case 'full':
      return `${firstName} ${lastName}`;
    case 'first-last':
      return `${firstName} ${lastName}`;
    case 'last-first':
      return `${lastName}, ${firstName}`;
    case 'initials':
      return getInitials(firstName, lastName);
    default:
      return `${firstName} ${lastName}`;
  }
}

// -----------------------------------------------------------------------------
// Order Number Formatting
// -----------------------------------------------------------------------------

export function formatOrderNumber(orderId: string): string {
  if (orderId.startsWith('ORD-')) return orderId;
  return `ORD-${orderId.toUpperCase()}`;
}

// -----------------------------------------------------------------------------
// Quantity Formatting
// -----------------------------------------------------------------------------

export function formatQuantity(quantity: number, unit = 'pcs'): string {
  return `${quantity} ${unit}`;
}

// -----------------------------------------------------------------------------
// Weight Formatting
// -----------------------------------------------------------------------------

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)} kg`;
  }
  return `${grams} g`;
}