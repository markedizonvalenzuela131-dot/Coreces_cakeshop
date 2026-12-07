// ============================================================================
// CorecesCake Bakery - Date/Time Utilities
// ============================================================================

import { ENV } from '@/constants/config';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface DateRange {
  start: Date;
  end: Date;
}

export interface TimeSlot {
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface BusinessHours {
  open: string;  // HH:MM
  close: string; // HH:MM
  days: number[]; // 0-6 (Sunday-Saturday)
}

// -----------------------------------------------------------------------------
// Core Date Functions
// -----------------------------------------------------------------------------

/**
 * Get current date in local timezone
 */
export function now(): Date {
  return new Date();
}

/**
 * Create date from ISO string, handling timezone correctly
 */
export function parseISODate(dateString: string): Date {
  return new Date(dateString);
}

/**
 * Create date from date-only string (YYYY-MM-DD) as local midnight
 */
export function parseLocalDate(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Format date as YYYY-MM-DD for input[type="date"]
 */
export function toLocalDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date as YYYY-MM-DDTHH:MM for input[type="datetime-local"]
 */
export function toLocalDateTimeInputValue(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// -----------------------------------------------------------------------------
// Date Formatting
// -----------------------------------------------------------------------------

export interface FormatDateOptions {
  format?: 'short' | 'medium' | 'long' | 'full' | 'iso' | 'time' | 'datetime';
  locale?: string;
  timeZone?: string;
}

export function formatDate(
  date: Date | string,
  options: FormatDateOptions = {}
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return 'Invalid Date';

  const {
    format = 'medium',
    locale = ENV.CURRENCY_LOCALE,
    timeZone = 'Asia/Manila',
  } = options;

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
      return toLocalDateInputValue(d);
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

  return new Intl.DateTimeFormat(locale, formatOptions).format(d);
}

export function formatDateTime(date: Date | string, options: Omit<FormatDateOptions, 'format'> = {}): string {
  return formatDate(date, { ...options, format: 'datetime' });
}

export function formatTime(date: Date | string, options: Omit<FormatDateOptions, 'format'> = {}): string {
  return formatDate(date, { ...options, format: 'time' });
}

// -----------------------------------------------------------------------------
// Relative Time
// -----------------------------------------------------------------------------

export function formatRelativeTime(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();

  const absDiffMs = Math.abs(diffMs);
  const diffSecs = Math.floor(absDiffMs / 1000);
  const diffMins = Math.floor(absDiffMs / 60000);
  const diffHours = Math.floor(absDiffMs / 3600000);
  const diffDays = Math.floor(absDiffMs / 86400000);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  const isPast = diffMs > 0;
  const suffix = isPast ? 'ago' : 'from now';

  if (diffSecs < 30) return 'Just now';
  if (diffMins < 1) return 'Less than a minute ' + suffix;
  if (diffMins < 60) return `${diffMins}m ${suffix}`;
  if (diffHours < 24) return `${diffHours}h ${suffix}`;
  if (diffDays < 7) return `${diffDays}d ${suffix}`;
  if (diffWeeks < 4) return `${diffWeeks}w ${suffix}`;
  if (diffMonths < 12) return `${diffMonths}mo ${suffix}`;
  return `${diffYears}y ${suffix}`;
}

export function formatTimeAgo(date: Date | string): string {
  return formatRelativeTime(date);
}

export function formatTimeUntil(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();

  if (diffMs <= 0) return 'Expired';

  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffSecs < 60) return `${diffSecs}s`;
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  return `${diffDays}d`;
}

// -----------------------------------------------------------------------------
// Time Slot Formatting
// -----------------------------------------------------------------------------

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

export function parseTimeSlot(timeStr: string): TimeSlot | null {
  if (!timeStr.includes('-')) return null;
  const [start, end] = timeStr.split('-');
  return { start, end };
}

export function format24to12(hours24: string): string {
  const [hours, minutes] = hours24.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

export function format12to24(time12: string): string {
  const match = time12.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return time12;

  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const period = match[3].toUpperCase();

  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  return `${hours.toString().padStart(2, '0')}:${minutes}`;
}

// -----------------------------------------------------------------------------
// Date Arithmetic
// -----------------------------------------------------------------------------

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7);
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

export function addYears(date: Date, years: number): Date {
  const result = new Date(date);
  result.setFullYear(result.getFullYear() + years);
  return result;
}

export function subDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

export function startOfWeek(date: Date, weekStartsOn = 0): Date {
  const result = new Date(date);
  const day = result.getDay();
  const diff = (day < weekStartsOn ? 7 : 0) + day - weekStartsOn;
  result.setDate(result.getDate() - diff);
  return startOfDay(result);
}

export function endOfWeek(date: Date, weekStartsOn = 0): Date {
  const result = startOfWeek(date, weekStartsOn);
  result.setDate(result.getDate() + 6);
  return endOfDay(result);
}

export function startOfMonth(date: Date): Date {
  const result = new Date(date);
  result.setDate(1);
  return startOfDay(result);
}

export function endOfMonth(date: Date): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + 1, 0);
  return endOfDay(result);
}

export function startOfYear(date: Date): Date {
  const result = new Date(date);
  result.setMonth(0, 1);
  return startOfDay(result);
}

export function endOfYear(date: Date): Date {
  const result = new Date(date);
  result.setMonth(11, 31);
  return endOfDay(result);
}

// -----------------------------------------------------------------------------
// Date Comparisons
// -----------------------------------------------------------------------------

export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

export function isBefore(date1: Date, date2: Date): boolean {
  return date1.getTime() < date2.getTime();
}

export function isAfter(date1: Date, date2: Date): boolean {
  return date1.getTime() > date2.getTime();
}

export function isBetween(date: Date, start: Date, end: Date): boolean {
  return date.getTime() >= start.getTime() && date.getTime() <= end.getTime();
}

export function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

export function isTomorrow(date: Date): boolean {
  return isSameDay(date, addDays(new Date(), 1));
}

export function isYesterday(date: Date): boolean {
  return isSameDay(date, subDays(new Date(), 1));
}

export function isThisWeek(date: Date): boolean {
  const now = new Date();
  return isBetween(date, startOfWeek(now), endOfWeek(now));
}

export function isThisMonth(date: Date): boolean {
  const now = new Date();
  return isBetween(date, startOfMonth(now), endOfMonth(now));
}

export function isThisYear(date: Date): boolean {
  const now = new Date();
  return isBetween(date, startOfYear(now), endOfYear(now));
}

export function isPast(date: Date): boolean {
  return isBefore(date, new Date());
}

export function isFuture(date: Date): boolean {
  return isAfter(date, new Date());
}

// -----------------------------------------------------------------------------
// Difference Calculations
// -----------------------------------------------------------------------------

export function differenceInDays(date1: Date, date2: Date): number {
  const start = startOfDay(date1);
  const end = startOfDay(date2);
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

export function differenceInHours(date1: Date, date2: Date): number {
  return Math.round((date2.getTime() - date1.getTime()) / 3600000);
}

export function differenceInMinutes(date1: Date, date2: Date): number {
  return Math.round((date2.getTime() - date1.getTime()) / 60000);
}

export function differenceInSeconds(date1: Date, date2: Date): number {
  return Math.round((date2.getTime() - date1.getTime()) / 1000);
}

// -----------------------------------------------------------------------------
// Business Hours & Pickup
// -----------------------------------------------------------------------------

export function isWithinBusinessHours(
  date: Date,
  businessHours: BusinessHours
): boolean {
  const day = date.getDay();
  if (!businessHours.days.includes(day)) return false;

  const [openHour, openMin] = businessHours.open.split(':').map(Number);
  const [closeHour, closeMin] = businessHours.close.split(':').map(Number);

  const dateHour = date.getHours();
  const dateMin = date.getMinutes();

  const openMinutes = openHour * 60 + openMin;
  const closeMinutes = closeHour * 60 + closeMin;
  const currentMinutes = dateHour * 60 + dateMin;

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

export function getNextBusinessDay(
  date: Date,
  businessHours: BusinessHours
): Date {
  const result = new Date(date);
  for (let i = 0; i < 7; i++) {
    if (businessHours.days.includes(result.getDay())) {
      return result;
    }
    result.setDate(result.getDate() + 1);
  }
  return date;
}

export function generateTimeSlots(
  startTime: string,
  endTime: string,
  intervalMinutes: number = 60
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);

  let currentMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  while (currentMinutes + intervalMinutes <= endMinutes) {
    const start = `${Math.floor(currentMinutes / 60).toString().padStart(2, '0')}:${(currentMinutes % 60).toString().padStart(2, '0')}`;
    currentMinutes += intervalMinutes;
    const end = `${Math.floor(currentMinutes / 60).toString().padStart(2, '0')}:${(currentMinutes % 60).toString().padStart(2, '0')}`;
    slots.push({ start, end });
  }

  return slots;
}

// -----------------------------------------------------------------------------
// Pickup Date Helpers
// -----------------------------------------------------------------------------

export function getAvailablePickupDates(
  advanceDays = ENV.PICKUP_ADVANCE_DAYS,
  excludedDays: number[] = [] // days of week to exclude (0=Sun, 6=Sat)
): Array<{ date: string; label: string; isAvailable: boolean }> {
  const dates: Array<{ date: string; label: string; isAvailable: boolean }> = [];
  const today = startOfDay(new Date());

  for (let i = 1; i <= advanceDays; i++) {
    const date = addDays(today, i);
    const dayOfWeek = date.getDay();

    dates.push({
      date: toLocalDateInputValue(date),
      label: formatDate(date, { format: 'full' }),
      isAvailable: !excludedDays.includes(dayOfWeek),
    });
  }

  return dates;
}

export function isValidPickupDate(date: Date, advanceDays = ENV.PICKUP_ADVANCE_DAYS): boolean {
  const today = startOfDay(new Date());
  const maxDate = addDays(today, advanceDays);
  return isBetween(date, today, maxDate);
}

// -----------------------------------------------------------------------------
// Age Calculation
// -----------------------------------------------------------------------------

export function calculateAge(dateOfBirth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
}

// -----------------------------------------------------------------------------
// Calendar Helpers
// -----------------------------------------------------------------------------

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export function getWeeksInMonth(year: number, month: number): Date[][] {
  const weeks: Date[][] = [];
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInMonth = getDaysInMonth(year, month);

  let currentDate = 1;
  let week: Date[] = [];

  // Fill first week
  for (let i = 0; i < firstDay; i++) {
    week.push(new Date(year, month, 0 - (firstDay - 1 - i)));
  }

  while (currentDate <= daysInMonth) {
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
    week.push(new Date(year, month, currentDate));
    currentDate++;
  }

  // Fill last week
  while (week.length < 7) {
    const lastDate = week[week.length - 1];
    week.push(new Date(lastDate.getTime() + 86400000));
  }

  if (week.length > 0) {
    weeks.push(week);
  }

  return weeks;
}

// -----------------------------------------------------------------------------
// Date Validation
// -----------------------------------------------------------------------------

export function isValidDate(date: unknown): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

export function isValidISODateString(value: string): boolean {
  const date = new Date(value);
  return isValidDate(date) && value === date.toISOString().split('T')[0];
}

// -----------------------------------------------------------------------------
// Date Range Helpers
// -----------------------------------------------------------------------------

export function getDateRange(
  period: 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'lastYear'
): DateRange {
  const now = startOfDay(new Date());

  switch (period) {
    case 'today':
      return { start: now, end: endOfDay(now) };
    case 'yesterday': {
      const yesterday = subDays(now, 1);
      return { start: yesterday, end: endOfDay(yesterday) };
    }
    case 'thisWeek':
      return { start: startOfWeek(now), end: endOfWeek(now) };
    case 'lastWeek': {
      const lastWeekStart = subDays(startOfWeek(now), 7);
      return { start: lastWeekStart, end: endOfWeek(lastWeekStart) };
    }
    case 'thisMonth':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'lastMonth': {
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { start: lastMonthStart, end: endOfMonth(lastMonthStart) };
    }
    case 'thisYear':
      return { start: startOfYear(now), end: endOfYear(now) };
    case 'lastYear': {
      const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
      return { start: lastYearStart, end: endOfYear(lastYearStart) };
    }
    default:
      return { start: now, end: endOfDay(now) };
  }
}

// -----------------------------------------------------------------------------
// Timezone Helpers
// -----------------------------------------------------------------------------

export function toTimeZone(date: Date, timeZone: string): Date {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const values: Record<string, string> = {};
  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return new Date(
    Date.UTC(
      parseInt(values.year, 10),
      parseInt(values.month, 10) - 1,
      parseInt(values.day, 10),
      parseInt(values.hour, 10),
      parseInt(values.minute, 10),
      parseInt(values.second, 10)
    )
  );
}

export function fromTimeZone(date: Date, timeZone: string): Date {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const values: Record<string, string> = {};
  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return new Date(
    Date.UTC(
      parseInt(values.year, 10),
      parseInt(values.month, 10) - 1,
      parseInt(values.day, 10),
      parseInt(values.hour, 10),
      parseInt(values.minute, 10),
      parseInt(values.second, 10)
    )
  );
}

// -----------------------------------------------------------------------------
// Export All
// -----------------------------------------------------------------------------

export const dateUtils = {
  now,
  parseISODate,
  parseLocalDate,
  toLocalDateInputValue,
  toLocalDateTimeInputValue,
  formatDate,
  formatDateTime,
  formatTime,
  formatRelativeTime,
  formatTimeAgo,
  formatTimeUntil,
  formatTimeSlot,
  parseTimeSlot,
  format24to12,
  format12to24,
  addDays,
  addWeeks,
  addMonths,
  addYears,
  subDays,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  isSameDay,
  isBefore,
  isAfter,
  isBetween,
  isToday,
  isTomorrow,
  isYesterday,
  isThisWeek,
  isThisMonth,
  isThisYear,
  isPast,
  isFuture,
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  differenceInSeconds,
  isWithinBusinessHours,
  getNextBusinessDay,
  generateTimeSlots,
  getAvailablePickupDates,
  isValidPickupDate,
  calculateAge,
  getDaysInMonth,
  getFirstDayOfMonth,
  getWeeksInMonth,
  isValidDate,
  isValidISODateString,
  getDateRange,
  toTimeZone,
  fromTimeZone,
};

export default dateUtils;