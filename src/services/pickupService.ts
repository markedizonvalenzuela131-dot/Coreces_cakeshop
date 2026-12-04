// ============================================================================
// CorecesCake Bakery - Pickup Schedule API
// ============================================================================

import { ENV } from '@/constants/config';
import type { PickupTimeSlot, PaginatedResponse, PaginationParams } from '@/types';
import type { PickupScheduleRecord } from '@/data/mockData.types';
import { api, API_ENDPOINTS } from './api';

export type PickupScheduleInput = Pick<
  PickupScheduleRecord,
  'preferredDate' | 'preferredTime' | 'availabilityFlag' | 'notes' | 'maxOrders'
>;

export interface PickupScheduleQuery extends Partial<PaginationParams> {
  dateFrom?: string;
  dateTo?: string;
  availableOnly?: boolean;
}

function requireData<T>(response: { success: boolean; data?: T; message?: string }): T {
  if (!response.success || response.data === undefined) {
    throw new Error(response.message || 'The pickup schedule request failed.');
  }
  return response.data;
}

export const pickupService = {
  async getPickupSchedules(params: PickupScheduleQuery = {}): Promise<PaginatedResponse<PickupScheduleRecord>> {
    const response = await api.get<PaginatedResponse<PickupScheduleRecord>>(API_ENDPOINTS.PICKUP.SCHEDULES, {
      params: {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? ENV.MAX_PAGE_SIZE,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        availableOnly: params.availableOnly,
      },
    });
    return requireData(response);
  },

  async getAllPickupSchedules(): Promise<PickupScheduleRecord[]> {
    const schedules: PickupScheduleRecord[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const response = await this.getPickupSchedules({ page, pageSize: ENV.MAX_PAGE_SIZE });
      schedules.push(...response.items);
      totalPages = response.totalPages;
      page += 1;
    } while (page <= totalPages);

    return schedules;
  },

  async getPickupSchedule(id: string): Promise<PickupScheduleRecord> {
    const response = await api.get<PickupScheduleRecord>(API_ENDPOINTS.PICKUP.SCHEDULE(encodeURIComponent(id)));
    return requireData(response);
  },

  async getAvailableTimeSlots(date: string): Promise<PickupTimeSlot[]> {
    const response = await api.get<PickupTimeSlot[]>(API_ENDPOINTS.PICKUP.AVAILABILITY, {
      params: { date },
    });
    return requireData(response);
  },

  async createPickupSchedule(data: PickupScheduleInput): Promise<PickupScheduleRecord> {
    const response = await api.post<PickupScheduleRecord>(API_ENDPOINTS.PICKUP.SCHEDULES, data);
    return requireData(response);
  },

  async updatePickupSchedule(id: string, data: Partial<PickupScheduleInput>): Promise<PickupScheduleRecord> {
    const response = await api.patch<PickupScheduleRecord>(API_ENDPOINTS.PICKUP.SCHEDULE(encodeURIComponent(id)), data);
    return requireData(response);
  },

  async deletePickupSchedule(id: string): Promise<void> {
    const response = await api.delete(API_ENDPOINTS.PICKUP.SCHEDULE(encodeURIComponent(id)));
    if (!response.success) throw new Error(response.message || 'The pickup schedule could not be deleted.');
  },

  async getPickupSchedulesByDateRange(startDate: string, endDate: string): Promise<PickupScheduleRecord[]> {
    const schedules: PickupScheduleRecord[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const response = await this.getPickupSchedules({
        page,
        pageSize: ENV.MAX_PAGE_SIZE,
        dateFrom: startDate,
        dateTo: endDate,
      });
      schedules.push(...response.items);
      totalPages = response.totalPages;
      page += 1;
    } while (page <= totalPages);

    return schedules;
  },

  async bulkCreateSchedules(schedules: PickupScheduleInput[]): Promise<PickupScheduleRecord[]> {
    const response = await api.post<PickupScheduleRecord[]>(`${API_ENDPOINTS.PICKUP.SCHEDULES}/bulk`, { schedules });
    return requireData(response);
  },

  async getAvailableSlotsForOrder(date: string): Promise<{ slots: PickupTimeSlot[]; maxOrdersPerSlot: number }> {
    const slots = await this.getAvailableTimeSlots(date);
    return {
      slots,
      maxOrdersPerSlot: ENV.PICKUP_MAX_ORDERS_PER_SLOT,
    };
  },

  async isTimeSlotAvailable(date: string, timeSlot: string): Promise<boolean> {
    const slots = await this.getAvailableTimeSlots(date);
    return slots.find(slot => `${slot.startTime}-${slot.endTime}` === timeSlot)?.isAvailable ?? false;
  },
};

export default pickupService;
