export type AdminReportRange = 'today' | 'week' | 'month' | 'quarter' | 'year';

export interface DateWindow {
  start: Date;
  end: Date;
  previousStart: Date;
  previousEnd: Date;
}

export interface MetricChange {
  text: string;
  direction: 'up' | 'down' | 'same';
}

function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function getDateWindow(
  range: AdminReportRange,
  now = new Date(),
  mode: 'calendar' | 'rolling' = 'calendar'
): DateWindow {
  const end = new Date(now);
  let start: Date;

  if (mode === 'rolling') {
    const daysByRange: Record<AdminReportRange, number> = {
      today: 1,
      week: 7,
      month: 30,
      quarter: 90,
      year: 365,
    };
    start = startOfDay(now);
    start.setDate(start.getDate() - daysByRange[range] + 1);
  } else {
    start = startOfDay(now);
    if (range === 'week') {
      const daysSinceMonday = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - daysSinceMonday);
    } else if (range === 'month') {
      start.setDate(1);
    } else if (range === 'quarter') {
      start.setMonth(Math.floor(start.getMonth() / 3) * 3, 1);
    } else if (range === 'year') {
      start.setMonth(0, 1);
    }
  }

  const periodLength = end.getTime() - start.getTime() + 1;
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - periodLength + 1);

  return { start, end, previousStart, previousEnd };
}

export function isInDateWindow(value: string, start: Date, end: Date): boolean {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) && timestamp >= start.getTime() && timestamp <= end.getTime();
}

export function getMetricChange(current: number, previous: number): MetricChange {
  if (previous === 0) {
    return current === 0
      ? { text: 'No change', direction: 'same' }
      : { text: 'New', direction: 'up' };
  }

  const percent = ((current - previous) / Math.abs(previous)) * 100;
  const direction = percent > 0 ? 'up' : percent < 0 ? 'down' : 'same';
  const sign = percent > 0 ? '+' : '';
  return {
    text: `${sign}${percent.toFixed(1)}% vs previous period`,
    direction,
  };
}

export function getCustomerIdentity(order: {
  customerId?: string;
  customerEmail?: string;
  customerName: string;
}): string {
  return order.customerId?.trim() || order.customerEmail?.trim().toLowerCase() || order.customerName.trim().toLowerCase();
}

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
