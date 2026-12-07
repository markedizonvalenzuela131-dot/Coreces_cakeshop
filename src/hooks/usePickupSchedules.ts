// ============================================================================
// CorecesCake Bakery - usePickupSchedules Hook
// ============================================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { PickupScheduleRecord, TimeSlot } from '@/data/mockData.types';
import { TIME_SLOTS } from '@/data/mockData';
import { pickupService, type PickupScheduleInput } from '@/services/pickupService';

export interface PickupScheduleFilters {
  date?: string;
  availableOnly?: boolean;
  view?: 'calendar' | 'list';
}

export interface UsePickupSchedulesResult {
  schedules: PickupScheduleRecord[];
  filteredSchedules: PickupScheduleRecord[];
  timeSlots: TimeSlot[];
  totalCount: number;
  filters: PickupScheduleFilters;
  setFilters: (filters: Partial<PickupScheduleFilters>) => void;
  getAvailableSlots: (date: string) => PickupScheduleRecord[];
  getScheduleById: (id: string) => PickupScheduleRecord | undefined;
  getSlotsForDateRange: (startDate: string, endDate: string) => PickupScheduleRecord[];
  clearFilters: () => void;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
  refreshSchedules: (silent?: boolean) => Promise<void>;
  createSchedule: (schedule: PickupScheduleInput) => Promise<PickupScheduleRecord>;
  updateSchedule: (id: string, updates: Partial<PickupScheduleInput>) => Promise<PickupScheduleRecord>;
  deleteSchedule: (id: string) => Promise<void>;
  bulkCreateSchedules: (schedules: PickupScheduleInput[]) => Promise<PickupScheduleRecord[]>;
}

const DEFAULT_FILTERS: PickupScheduleFilters = {
  date: '',
  availableOnly: false,
  view: 'list',
};

function sortSchedules(schedules: PickupScheduleRecord[]): PickupScheduleRecord[] {
  return [...schedules].sort((a, b) => {
    const dateCompare = a.preferredDate.localeCompare(b.preferredDate);
    return dateCompare || a.preferredTime.localeCompare(b.preferredTime);
  });
}

export function usePickupSchedules(): UsePickupSchedulesResult {
  const [filters, setFiltersState] = useState<PickupScheduleFilters>(DEFAULT_FILTERS);
  const [schedules, setSchedules] = useState<PickupScheduleRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scheduleRevisionRef = useRef(0);

  const refreshSchedules = useCallback(async (silent = false) => {
    const revisionAtStart = scheduleRevisionRef.current;
    if (!silent) setIsLoading(true);
    try {
      const latestSchedules = await pickupService.getAllPickupSchedules();
      if (revisionAtStart === scheduleRevisionRef.current) {
        setSchedules(sortSchedules(latestSchedules));
        setError(null);
      }
    } catch (refreshError) {
      const message = refreshError instanceof Error ? refreshError.message : 'Could not load pickup schedules.';
      if (revisionAtStart === scheduleRevisionRef.current) setError(message);
      throw refreshError;
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSchedules().catch(() => undefined);
  }, [refreshSchedules]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void refreshSchedules(true).catch(() => undefined);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [refreshSchedules]);

  const filteredSchedules = useMemo(() => {
    return sortSchedules(schedules.filter((schedule) => {
      const matchesDate = !filters.date || schedule.preferredDate === filters.date;
      const matchesAvailability = !filters.availableOnly || (
        schedule.availabilityFlag && schedule.currentOrders < schedule.maxOrders
      );
      return matchesDate && matchesAvailability;
    }));
  }, [schedules, filters]);

  const setFilters = useCallback((newFilters: Partial<PickupScheduleFilters>) => {
    setFiltersState((previous) => ({ ...previous, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  const getAvailableSlots = useCallback((date: string) => {
    return schedules.filter((schedule) =>
      schedule.preferredDate === date &&
      schedule.availabilityFlag &&
      schedule.currentOrders < schedule.maxOrders
    );
  }, [schedules]);

  const getScheduleById = useCallback((id: string) => {
    return schedules.find((schedule) => schedule.pickupScheduleId === id);
  }, [schedules]);

  const getSlotsForDateRange = useCallback((startDate: string, endDate: string) => {
    return schedules.filter((schedule) =>
      schedule.preferredDate >= startDate && schedule.preferredDate <= endDate
    );
  }, [schedules]);

  const createSchedule = useCallback(async (schedule: PickupScheduleInput) => {
    const created = await pickupService.createPickupSchedule(schedule);
    scheduleRevisionRef.current += 1;
    setSchedules((previous) => sortSchedules([...previous, created]));
    setError(null);
    return created;
  }, []);

  const updateSchedule = useCallback(async (id: string, updates: Partial<PickupScheduleInput>) => {
    const updated = await pickupService.updatePickupSchedule(id, updates);
    scheduleRevisionRef.current += 1;
    setSchedules((previous) => sortSchedules(previous.map((schedule) =>
      schedule.pickupScheduleId === id ? updated : schedule
    )));
    setError(null);
    return updated;
  }, []);

  const deleteSchedule = useCallback(async (id: string) => {
    await pickupService.deletePickupSchedule(id);
    scheduleRevisionRef.current += 1;
    setSchedules((previous) => previous.filter((schedule) => schedule.pickupScheduleId !== id));
    setError(null);
  }, []);

  const bulkCreateSchedules = useCallback(async (scheduleInputs: PickupScheduleInput[]) => {
    const created = await pickupService.bulkCreateSchedules(scheduleInputs);
    scheduleRevisionRef.current += 1;
    setSchedules((previous) => sortSchedules([...previous, ...created]));
    setError(null);
    return created;
  }, []);

  return {
    schedules,
    filteredSchedules,
    timeSlots: TIME_SLOTS,
    totalCount: filteredSchedules.length,
    filters,
    setFilters,
    getAvailableSlots,
    getScheduleById,
    getSlotsForDateRange,
    clearFilters,
    hasActiveFilters: Boolean(filters.date || filters.availableOnly),
    isLoading,
    error,
    refreshSchedules,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    bulkCreateSchedules,
  };
}
