// ============================================================================
// SweetCrumb Bakery - PickupCalendar Component
// ============================================================================

import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn, formatDate, formatTime, parseLocalDateInputValue, toLocalDateInputValue } from '@/lib/utils';
import type { PickupScheduleRecord, TimeSlot } from '@/data/mockData.types';

interface PickupCalendarProps {
  schedules: PickupScheduleRecord[];
  timeSlots: TimeSlot[];
  selectedDate?: string;
  onSelectDate: (date: string) => void;
  onSelectSlot?: (schedule: PickupScheduleRecord) => void;
  minDate?: string;
  maxDate?: string;
  adminMode?: boolean;
  className?: string;
}

export function PickupCalendar({
  schedules,
  timeSlots,
  selectedDate,
  onSelectDate,
  onSelectSlot,
  minDate,
  maxDate,
  adminMode = false,
  className,
}: PickupCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const min = minDate ? parseLocalDateInputValue(minDate) : today;
  const max = maxDate ? parseLocalDateInputValue(maxDate) : null;

  const daysInMonth = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days: (Date | null)[] = [];

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push(new Date(year, month, -i));
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    // Next month days to fill the grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      days.push(new Date(year, month + 1, i));
    }

    return days;
  }, [currentMonth]);

  const getSchedulesForDate = (date: Date): PickupScheduleRecord[] => {
    const dateStr = toLocalDateInputValue(date);
    return schedules.filter(s => s.preferredDate === dateStr);
  };

  const isDateSelectable = (date: Date): boolean => {
    if (date < min) return false;
    if (max && date > max) return false;
    if (adminMode) return true;
    const schedulesForDate = getSchedulesForDate(date);
    return schedulesForDate.some(s => s.availabilityFlag && s.currentOrders < s.maxOrders);
  };

  const isSelected = (date: Date): boolean => {
    if (!selectedDate) return false;
    return toLocalDateInputValue(date) === selectedDate;
  };

  const isToday = (date: Date): boolean => {
    return date.toDateString() === today.toDateString();
  };

  const isCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === currentMonth.getMonth();
  };

  const handleDateClick = (date: Date) => {
    if (!isDateSelectable(date)) return;
    onSelectDate(toLocalDateInputValue(date));
  };

  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className={cn('bg-white rounded-2xl border border-border p-3 sm:p-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <Button variant="ghost" size="icon" onClick={handlePrevMonth} aria-label="Previous month">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <h3 className="text-heading-sm font-semibold text-charcoal-900">{monthName}</h3>
        <Button variant="ghost" size="icon" onClick={handleNextMonth} aria-label="Next month">
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-0.5 mb-1.5">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
          <div key={day} className="text-center text-[10px] font-semibold text-text-muted py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {daysInMonth.map((date, index) => {
          if (!date) return <div key={index} />;

          const schedulesForDate = getSchedulesForDate(date);
          const availableSlots = schedulesForDate.filter(s => s.availabilityFlag && s.currentOrders < s.maxOrders);
          const totalSlots = schedulesForDate.length;
          const selectable = isDateSelectable(date);
          const selected = isSelected(date);
          const currentMonthDay = isCurrentMonth(date);
          const todayFlag = isToday(date);

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleDateClick(date)}
              disabled={!selectable}
              className={cn(
                'relative h-8 sm:h-9 rounded-lg flex flex-col items-center justify-center transition-all',
                'text-[11px] sm:text-[12px] font-medium leading-none',
                !currentMonthDay && 'text-charcoal-300',
                currentMonthDay && selectable && 'text-charcoal-900 hover:bg-warm-100',
                currentMonthDay && !selectable && 'text-charcoal-400 cursor-not-allowed',
                selected && 'bg-primary text-white',
                todayFlag && !selected && 'ring-2 ring-primary',
                todayFlag && selected && 'ring-2 ring-white'
              )}
              aria-label={date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              aria-selected={selected}
              aria-disabled={!selectable}
            >
              <span>{date.getDate()}</span>
              {selectable && currentMonthDay && (
                <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                  {availableSlots.slice(0, 2).map((slot, i) => (
                    <span
                      key={i}
                      className={cn(
                        'w-1 h-1 rounded-full',
                        selected ? 'bg-white' : 'bg-green-400'
                      )}
                    />
                  ))}
                  {availableSlots.length > 2 && (
                    <span className={cn(
                      'w-1 h-1 rounded-full',
                      selected ? 'bg-white/50' : 'bg-green-400/50'
                    )} />
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected date slots */}
      {selectedDate && (
        <div className="mt-4 pt-3 border-t border-border">
          <h4 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2">
            Slots for {formatDate(selectedDate, { format: 'short' })}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {timeSlots.map((slot) => {
              const schedule = schedules.find(
                s => s.preferredDate === selectedDate && s.preferredTime === slot.value
              );
              const available = Boolean(schedule?.availabilityFlag && schedule.currentOrders < schedule.maxOrders);
              const full = Boolean(schedule && schedule.currentOrders >= schedule.maxOrders);
              const canSelectSlot = Boolean(schedule && (adminMode || available));

              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => canSelectSlot && schedule && onSelectSlot?.(schedule)}
                  disabled={!canSelectSlot}
                  className={cn(
                    'px-2.5 py-1.5 rounded text-[11px] font-medium transition-all border',
                    available
                      ? 'border-primary bg-primary-50 text-primary hover:bg-primary-100'
                      : full
                      ? cn('border-amber-200 bg-amber-50 text-amber-600', adminMode ? 'cursor-pointer hover:bg-amber-100' : 'cursor-not-allowed')
                      : cn('border-charcoal-200 bg-charcoal-50 text-charcoal-400', adminMode && schedule ? 'cursor-pointer hover:bg-charcoal-100' : 'cursor-not-allowed')
                  )}
                  aria-pressed={false}
                >
                  {formatTime(slot.value)}
                  {schedule && (
                    <span className={cn('ml-1.5 text-[10px]', available ? 'text-green-600' : 'text-amber-600')}>
                      ({schedule.currentOrders}/{schedule.maxOrders})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {timeSlots.every(slot => {
            const schedule = schedules.find(s => s.preferredDate === selectedDate && s.preferredTime === slot.value);
            return !schedule || !schedule.availabilityFlag || schedule.currentOrders >= schedule.maxOrders;
          }) && (
            <p className="text-[11px] text-text-muted mt-2 text-center">
              No available slots for this date
            </p>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[10px] text-text-muted">
        {[
          { color: 'bg-green-400', label: 'Available' },
          { color: 'bg-amber-400', label: 'Full' },
          { color: 'bg-charcoal-200', label: 'Closed' },
          { color: 'ring-2 ring-primary bg-transparent', label: 'Today' },
          { color: 'bg-primary', label: 'Selected' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-1 whitespace-nowrap">
            <div className={cn('w-2 h-2 rounded-full', item.color)} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}