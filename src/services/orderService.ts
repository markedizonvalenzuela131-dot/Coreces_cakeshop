// ============================================================================
// CorecesCake Bakery - Order Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { Order, OrderFormData, OrderWithDetails, OrderSummary, PaginatedResponse, PaginationParams, FilterParams, OrderStatusName } from '@/types';

// -----------------------------------------------------------------------------
// Order Service
// -----------------------------------------------------------------------------

export const orderService = {
  // Get all orders (customer - own orders, admin - all orders)
  async getOrders(
    params?: PaginationParams & FilterParams
  ): Promise<PaginatedResponse<OrderSummary>> {
    const response = await api.getPaginated<OrderSummary>(API_ENDPOINTS.ORDERS.LIST, params);
    return response.data!;
  },

  // Get order by ID with full details
  async getOrder(id: string): Promise<OrderWithDetails> {
    const response = await api.get<OrderWithDetails>(API_ENDPOINTS.ORDERS.DETAIL(id));
    return response.data!;
  },

  // Get order summary (lighter version for lists)
  async getOrderSummary(id: string): Promise<OrderSummary> {
    const response = await api.get<OrderSummary>(`${API_ENDPOINTS.ORDERS.DETAIL(id)}/summary`);
    return response.data!;
  },

  // Create new order
  async createOrder(data: OrderFormData): Promise<Order> {
    const response = await api.post<Order>(API_ENDPOINTS.ORDERS.CREATE, data);
    return response.data!;
  },

  // Update order status (admin)
  async updateOrderStatus(orderId: string, statusId: string): Promise<Order> {
    const response = await api.patch<Order>(API_ENDPOINTS.ORDERS.UPDATE_STATUS(orderId), {
      orderStatusId: statusId,
    });
    return response.data!;
  },

  // Cancel order (customer or admin)
  async cancelOrder(orderId: string, reason?: string): Promise<Order> {
    const response = await api.post<Order>(API_ENDPOINTS.ORDERS.CANCEL(orderId), { reason });
    return response.data!;
  },

  // Get order history for customer
  async getOrderHistory(
    customerId: string,
    params?: PaginationParams & FilterParams
  ): Promise<PaginatedResponse<OrderSummary>> {
    const response = await api.getPaginated<OrderSummary>(
      `${API_ENDPOINTS.CUSTOMERS.ORDERS}/${customerId}`,
      params
    );
    return response.data!;
  },

  // Get orders by status (admin)
  async getOrdersByStatus(
    status: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<OrderSummary>> {
    const response = await api.getPaginated<OrderSummary>(API_ENDPOINTS.ORDERS.LIST, {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
      ...params,
      statusName: status as OrderStatusName,
    });
    return response.data!;
  },

  // Get recent orders (for dashboard)
  async getRecentOrders(limit = 10): Promise<OrderSummary[]> {
    const response = await api.get<OrderSummary[]>(`${API_ENDPOINTS.ORDERS.LIST}/recent`, {
      params: { limit },
    });
    return response.data!;
  },

  // Get order statistics (admin)
  async getOrderStats(): Promise<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
  }> {
    const response = await api.get<{
      totalOrders: number;
      pendingOrders: number;
      completedOrders: number;
      cancelledOrders: number;
      totalRevenue: number;
    }>(`${API_ENDPOINTS.ADMIN.STATS}/orders`);
    return response.data!;
  },

  // Export orders (admin)
  async exportOrders(params?: FilterParams): Promise<Blob> {
    const response = await fetch(
      `${API_ENDPOINTS.ORDERS.LIST}/export${new URLSearchParams(params as Record<string, string>).toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('corecescake_auth_token')}`,
        },
      }
    );
    return response.blob();
  },

  // Add order note (admin)
  async addOrderNote(orderId: string, note: string): Promise<Order> {
    const response = await api.post<Order>(`${API_ENDPOINTS.ORDERS.DETAIL(orderId)}/notes`, { note });
    return response.data!;
  },

  // Get order timeline
  async getOrderTimeline(orderId: string): Promise<Array<{
    status: string;
    timestamp: string;
    note?: string;
    updatedBy?: string;
  }>> {
    const response = await api.get<Array<{
      status: string;
      timestamp: string;
      note?: string;
      updatedBy?: string;
    }>>(`${API_ENDPOINTS.ORDERS.DETAIL(orderId)}/timeline`);
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

import { MOCK_ORDERS } from '@/data/mockData';
import type { OrderRecord } from '@/data/mockData.types';

export const mockOrderService = {
  async getOrders(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<OrderSummary>> {
    let filtered = [...MOCK_ORDERS];

    if (params?.statusName) {
      filtered = filtered.filter((o: OrderRecord) => o.statusName === params.statusName);
    }

    if (params?.dateFrom) {
      filtered = filtered.filter((o) => o.orderDate >= params.dateFrom!);
    }

    if (params?.dateTo) {
      filtered = filtered.filter((o) => o.orderDate <= params.dateTo!);
    }

    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.ceil(filtered.length / pageSize),
    };
  },

  async getOrder(id: string): Promise<OrderWithDetails> {
    const order = MOCK_ORDERS.find((o) => o.orderId === id);
    if (!order) throw new Error('Order not found');
    return order as unknown as OrderWithDetails;
  },

  async getRecentOrders(limit = 10): Promise<OrderSummary[]> {
    return MOCK_ORDERS.slice(0, limit).map((o: OrderRecord) => ({
      orderId: o.orderId,
      orderDate: o.orderDate,
      totalAmount: o.totalAmount,
      statusName: o.statusName,
      itemCount: o.items?.length || 0,
      pickupDate: o.pickupDate || '',
      pickupTime: o.pickupTime || '',
    }));
  },

  async getOrderStats() {
    const totalOrders = MOCK_ORDERS.length;
    const pendingOrders = MOCK_ORDERS.filter((o: OrderRecord) => o.statusName === 'Pending').length;
    const completedOrders = MOCK_ORDERS.filter((o: OrderRecord) => o.statusName === 'Completed').length;
    const cancelledOrders = MOCK_ORDERS.filter((o: OrderRecord) => o.statusName === 'Cancelled').length;
    const totalRevenue = MOCK_ORDERS.reduce((sum: number, o: OrderRecord) => sum + o.totalAmount, 0);

    return { totalOrders, pendingOrders, completedOrders, cancelledOrders, totalRevenue };
  },
};

export default orderService;