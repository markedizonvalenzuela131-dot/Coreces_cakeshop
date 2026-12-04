// ============================================================================
// CorecesCake Bakery - Payment Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { PaginatedResponse, PaginationParams, FilterParams } from '@/types';
import { PaymentMethod, PaymentStatus } from '@/constants/enums';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface Payment {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
  refundedAmount?: number;
  refundedAt?: string;
  refundReason?: string;
}

export interface PaymentIntent {
  paymentIntentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'requires_action' | 'processing' | 'succeeded' | 'canceled';
}

export interface RefundRequest {
  paymentId: string;
  amount?: number; // Partial refund if specified
  reason: string;
}

export interface PaymentMethodDetails {
  type: PaymentMethod;
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  gcashNumber?: string;
  paymayaNumber?: string;
  bankName?: string;
  accountLast4?: string;
}

// -----------------------------------------------------------------------------
// Payment Service
// -----------------------------------------------------------------------------

export const paymentService = {
  // Get all payments (admin)
  async getPayments(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<Payment>> {
    const response = await api.getPaginated<Payment>(API_ENDPOINTS.PAYMENTS.LIST, params);
    return response.data!;
  },

  // Get payment by ID
  async getPayment(id: string): Promise<Payment> {
    const response = await api.get<Payment>(API_ENDPOINTS.PAYMENTS.DETAIL(id));
    return response.data!;
  },

  // Get payment by order ID
  async getPaymentByOrder(orderId: string): Promise<Payment | null> {
    const response = await api.get<Payment>(`${API_ENDPOINTS.PAYMENTS.LIST}/order/${orderId}`);
    return response.data || null;
  },

  // Create payment intent (for online payments)
  async createPaymentIntent(data: {
    orderId: string;
    amount: number;
    currency: string;
    method: PaymentMethod;
    returnUrl?: string;
  }): Promise<PaymentIntent> {
    const response = await api.post<PaymentIntent>(API_ENDPOINTS.PAYMENTS.PROCESS, data);
    return response.data!;
  },

  // Confirm payment (after customer completes payment)
  async confirmPayment(paymentIntentId: string, paymentMethodId?: string): Promise<Payment> {
    const response = await api.post<Payment>(`${API_ENDPOINTS.PAYMENTS.PROCESS}/confirm`, {
      paymentIntentId,
      paymentMethodId,
    });
    return response.data!;
  },

  // Process cash on pickup payment
  async processCashPayment(orderId: string, amount: number): Promise<Payment> {
    const response = await api.post<Payment>(API_ENDPOINTS.PAYMENTS.PROCESS, {
      orderId,
      amount,
      method: PaymentMethod.CASH_ON_PICKUP,
    });
    return response.data!;
  },

  // Process refund
  async processRefund(data: RefundRequest): Promise<Payment> {
    const response = await api.post<Payment>(API_ENDPOINTS.PAYMENTS.REFUND(data.paymentId), data);
    return response.data!;
  },

  // Get payment statistics (admin)
  async getPaymentStats(): Promise<{
    totalRevenue: number;
    totalTransactions: number;
    successfulPayments: number;
    failedPayments: number;
    pendingPayments: number;
    totalRefunds: number;
    byMethod: Record<PaymentMethod, { count: number; amount: number }>;
    byStatus: Record<PaymentStatus, { count: number; amount: number }>;
  }> {
    const response = await api.get<{
      totalRevenue: number;
      totalTransactions: number;
      successfulPayments: number;
      failedPayments: number;
      pendingPayments: number;
      totalRefunds: number;
      byMethod: Record<PaymentMethod, { count: number; amount: number }>;
      byStatus: Record<PaymentStatus, { count: number; amount: number }>;
    }>(`${API_ENDPOINTS.ADMIN.STATS}/payments`);
    return response.data!;
  },

  // Get daily revenue report
  async getDailyRevenue(startDate: string, endDate: string): Promise<Array<{
    date: string;
    revenue: number;
    transactions: number;
    refunds: number;
  }>> {
    const response = await api.get<Array<{
      date: string;
      revenue: number;
      transactions: number;
      refunds: number;
    }>>(`${API_ENDPOINTS.PAYMENTS.LIST}/revenue/daily`, {
      params: { startDate, endDate },
    });
    return response.data!;
  },

  // Get revenue by payment method
  async getRevenueByMethod(startDate: string, endDate: string): Promise<Record<PaymentMethod, number>> {
    const response = await api.get<Record<PaymentMethod, number>>(`${API_ENDPOINTS.PAYMENTS.LIST}/revenue/by-method`, {
      params: { startDate, endDate },
    });
    return response.data!;
  },

  // Export payment report
  async exportPaymentReport(params?: FilterParams): Promise<Blob> {
    const response = await fetch(
      `${API_ENDPOINTS.PAYMENTS.LIST}/export${new URLSearchParams(params as Record<string, string>).toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('corecescake_auth_token')}`,
        },
      }
    );
    return response.blob();
  },

  // Get failed payments for retry
  async getFailedPayments(): Promise<Payment[]> {
    const response = await api.get<Payment[]>(`${API_ENDPOINTS.PAYMENTS.LIST}/failed`);
    return response.data!;
  },

  // Retry failed payment
  async retryPayment(paymentId: string): Promise<Payment> {
    const response = await api.post<Payment>(`${API_ENDPOINTS.PAYMENTS.DETAIL(paymentId)}/retry`, {});
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

export const mockPaymentService = {
  async getPayments(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<Payment>> {
    const mockPayments: Payment[] = [
      {
        paymentId: 'pay-1',
        orderId: 'ord-1',
        orderNumber: 'ORD-001',
        customerName: 'Juan Dela Cruz',
        amount: 150000, // in cents
        currency: 'PHP',
        method: PaymentMethod.GCASH,
        status: PaymentStatus.PAID,
        transactionId: 'GCASH-123456',
        paidAt: '2024-01-15T10:30:00Z',
        createdAt: '2024-01-15T10:25:00Z',
        updatedAt: '2024-01-15T10:30:00Z',
      },
      {
        paymentId: 'pay-2',
        orderId: 'ord-2',
        orderNumber: 'ORD-002',
        customerName: 'Maria Santos',
        amount: 250000,
        currency: 'PHP',
        method: PaymentMethod.CASH_ON_PICKUP,
        status: PaymentStatus.PENDING,
        createdAt: '2024-01-16T09:00:00Z',
        updatedAt: '2024-01-16T09:00:00Z',
      },
      {
        paymentId: 'pay-3',
        orderId: 'ord-3',
        orderNumber: 'ORD-003',
        customerName: 'Pedro Reyes',
        amount: 180000,
        currency: 'PHP',
        method: PaymentMethod.PAYMAYA,
        status: PaymentStatus.PAID,
        transactionId: 'PAYMAYA-789012',
        paidAt: '2024-01-16T14:15:00Z',
        createdAt: '2024-01-16T14:10:00Z',
        updatedAt: '2024-01-16T14:15:00Z',
      },
    ];

    let filtered = [...mockPayments];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.orderNumber.toLowerCase().includes(search) ||
          p.customerName.toLowerCase().includes(search) ||
          p.transactionId?.toLowerCase().includes(search)
      );
    }

    if (params?.statusName) {
      filtered = filtered.filter((p) => p.status === params.statusName);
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

  async getPaymentStats() {
    return {
      totalRevenue: 580000,
      totalTransactions: 3,
      successfulPayments: 2,
      failedPayments: 0,
      pendingPayments: 1,
      totalRefunds: 0,
      byMethod: {
        [PaymentMethod.CASH_ON_PICKUP]: { count: 1, amount: 250000 },
        [PaymentMethod.GCASH]: { count: 1, amount: 150000 },
        [PaymentMethod.PAYMAYA]: { count: 1, amount: 180000 },
        [PaymentMethod.BANK_TRANSFER]: { count: 0, amount: 0 },
        [PaymentMethod.CARD]: { count: 0, amount: 0 },
      },
      byStatus: {
        [PaymentStatus.PENDING]: { count: 1, amount: 250000 },
        [PaymentStatus.PAID]: { count: 2, amount: 330000 },
        [PaymentStatus.FAILED]: { count: 0, amount: 0 },
        [PaymentStatus.REFUNDED]: { count: 0, amount: 0 },
        [PaymentStatus.PARTIALLY_REFUNDED]: { count: 0, amount: 0 },
      },
    };
  },
};

export default paymentService;