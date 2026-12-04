// ============================================================================
// CorecesCake Bakery - Promotion Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { PaginatedResponse, PaginationParams, FilterParams } from '@/types';
import { PromotionType, PromotionStatus } from '@/constants/enums';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface Promotion {
  promotionId: string;
  code: string;
  name: string;
  description: string;
  type: PromotionType;
  value: number; // Percentage (0-100) or fixed amount in cents
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usageCount: number;
  startDate: string;
  endDate: string;
  status: PromotionStatus;
  applicableCategories?: string[];
  applicableProducts?: string[];
  customerSegments?: string[]; // 'new', 'returning', 'vip', 'all'
  isStackable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromotionFormData {
  code: string;
  name: string;
  description: string;
  type: PromotionType;
  value: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  startDate: string;
  endDate: string;
  applicableCategories?: string[];
  applicableProducts?: string[];
  customerSegments?: string[];
  isStackable: boolean;
}

export interface ValidatePromotionRequest {
  code: string;
  orderAmount: number;
  productIds?: string[];
  categoryIds?: string[];
  customerId?: string;
}

export interface ValidatePromotionResponse {
  valid: boolean;
  promotion?: Promotion;
  discountAmount: number;
  error?: string;
}

export interface PromotionUsage {
  promotionId: string;
  orderId: string;
  customerId: string;
  discountAmount: number;
  usedAt: string;
}

// -----------------------------------------------------------------------------
// Promotion Service
// -----------------------------------------------------------------------------

export const promotionService = {
  // Get all promotions
  async getPromotions(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<Promotion>> {
    const response = await api.getPaginated<Promotion>(API_ENDPOINTS.PROMOTIONS.LIST, params);
    return response.data!;
  },

  // Get promotion by ID
  async getPromotion(id: string): Promise<Promotion> {
    const response = await api.get<Promotion>(API_ENDPOINTS.PROMOTIONS.DETAIL(id));
    return response.data!;
  },

  // Get active promotions (for customers)
  async getActivePromotions(): Promise<Promotion[]> {
    const response = await api.get<Promotion[]>(`${API_ENDPOINTS.PROMOTIONS.LIST}/active`);
    return response.data!;
  },

  // Validate promotion code
  async validatePromotion(data: ValidatePromotionRequest): Promise<ValidatePromotionResponse> {
    const response = await api.post<ValidatePromotionResponse>(API_ENDPOINTS.PROMOTIONS.VALIDATE, data);
    return response.data!;
  },

  // Create promotion (admin)
  async createPromotion(data: PromotionFormData): Promise<Promotion> {
    const response = await api.post<Promotion>(API_ENDPOINTS.PROMOTIONS.LIST, data);
    return response.data!;
  },

  // Update promotion (admin)
  async updatePromotion(id: string, data: Partial<PromotionFormData>): Promise<Promotion> {
    const response = await api.patch<Promotion>(API_ENDPOINTS.PROMOTIONS.DETAIL(id), data);
    return response.data!;
  },

  // Delete promotion (admin)
  async deletePromotion(id: string): Promise<void> {
    await api.delete(API_ENDPOINTS.PROMOTIONS.DETAIL(id));
  },

  // Update promotion status (admin)
  async updatePromotionStatus(id: string, status: PromotionStatus): Promise<Promotion> {
    const response = await api.patch<Promotion>(API_ENDPOINTS.PROMOTIONS.DETAIL(id), { status });
    return response.data!;
  },

  // Get promotion usage statistics
  async getPromotionStats(promotionId: string): Promise<{
    totalUsage: number;
    totalDiscountGiven: number;
    uniqueCustomers: number;
    revenueImpact: number;
    usageByDate: Array<{ date: string; usage: number; discount: number }>;
  }> {
    const response = await api.get<{
      totalUsage: number;
      totalDiscountGiven: number;
      uniqueCustomers: number;
      revenueImpact: number;
      usageByDate: Array<{ date: string; usage: number; discount: number }>;
    }>(`${API_ENDPOINTS.PROMOTIONS.DETAIL(promotionId)}/stats`);
    return response.data!;
  },

  // Get all promotion usage (admin)
  async getPromotionUsage(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<PromotionUsage>> {
    const response = await api.getPaginated<PromotionUsage>(`${API_ENDPOINTS.PROMOTIONS.LIST}/usage`, params);
    return response.data!;
  },

  // Export promotion report
  async exportPromotionReport(params?: FilterParams): Promise<Blob> {
    const response = await fetch(
      `${API_ENDPOINTS.PROMOTIONS.LIST}/export${new URLSearchParams(params as Record<string, string>).toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('corecescake_auth_token')}`,
        },
      }
    );
    return response.blob();
  },

  // Duplicate promotion (admin)
  async duplicatePromotion(id: string): Promise<Promotion> {
    const response = await api.post<Promotion>(`${API_ENDPOINTS.PROMOTIONS.DETAIL(id)}/duplicate`, {});
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

export const mockPromotionService = {
  async getPromotions(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<Promotion>> {
    const mockPromotions: Promotion[] = [
      {
        promotionId: 'promo-1',
        code: 'WELCOME10',
        name: 'Welcome Discount',
        description: '10% off for new customers',
        type: PromotionType.PERCENTAGE,
        value: 10,
        minOrderAmount: 50000, // 500 PHP
        maxDiscountAmount: 20000, // 200 PHP
        usageLimit: 1000,
        usageCount: 245,
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-12-31T23:59:59Z',
        status: PromotionStatus.ACTIVE,
        customerSegments: ['new'],
        isStackable: false,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      },
      {
        promotionId: 'promo-2',
        code: 'FREEPICKUP',
        name: 'Free Pickup',
        description: 'Free pickup on orders over 1000 PHP',
        type: PromotionType.FREE_PICKUP,
        value: 0,
        minOrderAmount: 100000, // 1000 PHP
        usageLimit: 500,
        usageCount: 123,
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-06-30T23:59:59Z',
        status: PromotionStatus.ACTIVE,
        customerSegments: ['all'],
        isStackable: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      },
      {
        promotionId: 'promo-3',
        code: 'CHOCOLATE20',
        name: 'Chocolate Lovers',
        description: '20% off all chocolate cakes',
        type: PromotionType.PERCENTAGE,
        value: 20,
        minOrderAmount: 0,
        maxDiscountAmount: 50000, // 500 PHP
        usageLimit: 200,
        usageCount: 67,
        startDate: '2024-02-01T00:00:00Z',
        endDate: '2024-02-29T23:59:59Z',
        status: PromotionStatus.EXPIRED,
        applicableCategories: ['cat-chocolate'],
        customerSegments: ['all'],
        isStackable: false,
        createdAt: '2024-01-15T00:00:00Z',
        updatedAt: '2024-01-15T00:00:00Z',
      },
    ];

    let filtered = [...mockPromotions];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.code.toLowerCase().includes(search) ||
          p.name.toLowerCase().includes(search)
      );
    }

    if (params?.statusName) {
      filtered = filtered.filter((p) => String(p.status).toLowerCase() === String(params.statusName).toLowerCase());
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

  async getActivePromotions(): Promise<Promotion[]> {
    const { items } = await this.getPromotions();
    return items.filter((p) => p.status === PromotionStatus.ACTIVE && new Date(p.endDate) > new Date());
  },

  async validatePromotion(data: ValidatePromotionRequest): Promise<ValidatePromotionResponse> {
    const activePromotions = await this.getActivePromotions();
    const promotion = activePromotions.find((p) => p.code.toUpperCase() === data.code.toUpperCase());

    if (!promotion) {
      return { valid: false, discountAmount: 0, error: 'Invalid or expired promotion code' };
    }

    // Check minimum order amount
    if (promotion.minOrderAmount && data.orderAmount < promotion.minOrderAmount) {
      return {
        valid: false,
        discountAmount: 0,
        error: `Minimum order of ₱${(promotion.minOrderAmount / 100).toFixed(2)} required`,
      };
    }

    // Check category/product applicability
    if (promotion.applicableCategories?.length && data.categoryIds) {
      const hasApplicableCategory = data.categoryIds.some((id) =>
        promotion.applicableCategories!.includes(id)
      );
      if (!hasApplicableCategory) {
        return { valid: false, discountAmount: 0, error: 'Promotion not applicable to items in cart' };
      }
    }

    if (promotion.applicableProducts?.length && data.productIds) {
      const hasApplicableProduct = data.productIds.some((id) =>
        promotion.applicableProducts!.includes(id)
      );
      if (!hasApplicableProduct) {
        return { valid: false, discountAmount: 0, error: 'Promotion not applicable to items in cart' };
      }
    }

    // Calculate discount
    let discountAmount = 0;
    switch (promotion.type) {
      case PromotionType.PERCENTAGE:
        discountAmount = Math.floor((data.orderAmount * promotion.value) / 100);
        if (promotion.maxDiscountAmount) {
          discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
        }
        break;
      case PromotionType.FIXED_AMOUNT:
        discountAmount = promotion.value;
        break;
      case PromotionType.FREE_PICKUP:
        discountAmount = 0; // Handled separately
        break;
    }

    return { valid: true, promotion, discountAmount };
  },
};

export default promotionService;