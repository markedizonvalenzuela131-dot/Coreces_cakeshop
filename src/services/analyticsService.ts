// ============================================================================
// CorecesCake Bakery - Analytics Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { SalesAnalytics, ProductInventoryStatus } from '@/types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface RevenueAnalytics {
  totalRevenue: number;
  revenueByPeriod: Array<{ period: string; revenue: number; orders: number }>;
  revenueByCategory: Array<{ categoryName: string; revenue: number; percentage: number }>;
  revenueByProduct: Array<{ productId: string; productName: string; revenue: number; quantity: number }>;
  averageOrderValue: number;
}

export interface CustomerAnalytics {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  customerRetentionRate: number;
  averageOrdersPerCustomer: number;
  topCustomers: Array<{
    customerId: string;
    customerName: string;
    totalOrders: number;
    totalSpent: number;
    lastOrderDate: string;
  }>;
  customersByRegistrationPeriod: Array<{ period: string; count: number }>;
}

export interface ProductAnalytics {
  topSellingProducts: Array<{
    productId: string;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
    averageRating?: number;
  }>;
  worstSellingProducts: Array<{
    productId: string;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
  }>;
  productsByCategory: Array<{
    categoryName: string;
    productCount: number;
    totalQuantitySold: number;
    totalRevenue: number;
  }>;
  inventoryStatus: ProductInventoryStatus[];
}

export interface OrderAnalytics {
  totalOrders: number;
  ordersByStatus: Array<{ status: string; count: number; percentage: number }>;
  ordersByPeriod: Array<{ period: string; count: number }>;
  averageOrderValue: number;
  averagePreparationTime: number; // in hours
  cancellationRate: number;
  fulfillmentRate: number;
}

export interface PickupAnalytics {
  totalPickups: number;
  pickupsByPeriod: Array<{ period: string; count: number }>;
  pickupsByTimeSlot: Array<{ timeSlot: string; count: number; utilization: number }>;
  averageOrdersPerSlot: number;
  noShowRate: number;
}

export interface DashboardMetrics {
  revenue: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    thisYear: number;
    growthRate: number; // percentage
  };
  orders: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    pending: number;
    preparing: number;
    ready: number;
  };
  customers: {
    total: number;
    newThisMonth: number;
    activeThisMonth: number;
  };
  inventory: {
    lowStockItems: number;
    outOfStockItems: number;
    totalValue: number;
  };
}

// -----------------------------------------------------------------------------
// Analytics Service
// -----------------------------------------------------------------------------

export const analyticsService = {
  // Get dashboard metrics
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const response = await api.get<DashboardMetrics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/dashboard`);
    return response.data!;
  },

  // Get revenue analytics
  async getRevenueAnalytics(params: {
    startDate: string;
    endDate: string;
    groupBy?: 'day' | 'week' | 'month';
  }): Promise<RevenueAnalytics> {
    const response = await api.get<RevenueAnalytics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/revenue`, {
      params,
    });
    return response.data!;
  },

  // Get customer analytics
  async getCustomerAnalytics(params: {
    startDate: string;
    endDate: string;
  }): Promise<CustomerAnalytics> {
    const response = await api.get<CustomerAnalytics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/customers`, {
      params,
    });
    return response.data!;
  },

  // Get product analytics
  async getProductAnalytics(params: {
    startDate: string;
    endDate: string;
    categoryId?: string;
  }): Promise<ProductAnalytics> {
    const response = await api.get<ProductAnalytics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/products`, {
      params,
    });
    return response.data!;
  },

  // Get order analytics
  async getOrderAnalytics(params: {
    startDate: string;
    endDate: string;
  }): Promise<OrderAnalytics> {
    const response = await api.get<OrderAnalytics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/orders`, {
      params,
    });
    return response.data!;
  },

  // Get pickup analytics
  async getPickupAnalytics(params: {
    startDate: string;
    endDate: string;
  }): Promise<PickupAnalytics> {
    const response = await api.get<PickupAnalytics>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/pickup`, {
      params,
    });
    return response.data!;
  },

  // Get sales analytics (combined)
  async getSalesAnalytics(params: {
    startDate: string;
    endDate: string;
  }): Promise<SalesAnalytics> {
    const response = await api.get<SalesAnalytics>(API_ENDPOINTS.ADMIN.ANALYTICS, { params });
    return response.data!;
  },

  // Export analytics report
  async exportAnalyticsReport(type: 'revenue' | 'customers' | 'products' | 'orders' | 'pickup', params: {
    startDate: string;
    endDate: string;
    format?: 'csv' | 'excel' | 'pdf';
  }): Promise<Blob> {
    const response = await fetch(
      `${API_ENDPOINTS.ADMIN.ANALYTICS}/export/${type}${new URLSearchParams(params as Record<string, string>).toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('corecescake_auth_token')}`,
        },
      }
    );
    return response.blob();
  },

  // Get real-time metrics (for live dashboard)
  async getRealTimeMetrics(): Promise<{
    activeOrders: number;
    ordersLastHour: number;
    revenueLastHour: number;
    onlineCustomers: number;
  }> {
    const response = await api.get<{
      activeOrders: number;
      ordersLastHour: number;
      revenueLastHour: number;
      onlineCustomers: number;
    }>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/realtime`);
    return response.data!;
  },

  // Get comparison data (current period vs previous period)
  async getComparisonData(params: {
    startDate: string;
    endDate: string;
    previousStartDate: string;
    previousEndDate: string;
  }): Promise<{
    revenue: { current: number; previous: number; change: number };
    orders: { current: number; previous: number; change: number };
    customers: { current: number; previous: number; change: number };
    averageOrderValue: { current: number; previous: number; change: number };
  }> {
    const response = await api.get<{
      revenue: { current: number; previous: number; change: number };
      orders: { current: number; previous: number; change: number };
      customers: { current: number; previous: number; change: number };
      averageOrderValue: { current: number; previous: number; change: number };
    }>(`${API_ENDPOINTS.ADMIN.ANALYTICS}/comparison`, { params });
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

export const mockAnalyticsService = {
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    return {
      revenue: {
        today: 1250000, // 12,500 PHP
        thisWeek: 8750000,
        thisMonth: 35000000,
        thisYear: 420000000,
        growthRate: 12.5,
      },
      orders: {
        today: 15,
        thisWeek: 98,
        thisMonth: 420,
        pending: 5,
        preparing: 12,
        ready: 3,
      },
      customers: {
        total: 1250,
        newThisMonth: 85,
        activeThisMonth: 340,
      },
      inventory: {
        lowStockItems: 8,
        outOfStockItems: 3,
        totalValue: 250000000,
      },
    };
  },

  async getRevenueAnalytics(params: { startDate: string; endDate: string; groupBy?: 'day' | 'week' | 'month' }): Promise<RevenueAnalytics> {
    const groupBy = params.groupBy || 'day';
    const periods = groupBy === 'day' ? 30 : groupBy === 'week' ? 12 : 6;

    return {
      totalRevenue: 35000000,
      revenueByPeriod: Array.from({ length: periods }, (_, i) => ({
        period: `Period ${i + 1}`,
        revenue: Math.floor(Math.random() * 1000000) + 500000,
        orders: Math.floor(Math.random() * 20) + 10,
      })),
      revenueByCategory: [
        { categoryName: 'Chocolate Cakes', revenue: 12000000, percentage: 34.3 },
        { categoryName: 'Specialty Cakes', revenue: 10500000, percentage: 30.0 },
        { categoryName: 'Filipino Favorites', revenue: 7000000, percentage: 20.0 },
        { categoryName: 'Seasonal', revenue: 3500000, percentage: 10.0 },
        { categoryName: 'Mini Cakes', revenue: 2000000, percentage: 5.7 },
      ],
      revenueByProduct: [
        { productId: 'prod-1', productName: 'Classic Chocolate Cake', revenue: 5000000, quantity: 125 },
        { productId: 'prod-2', productName: 'Red Velvet Cake', revenue: 4200000, quantity: 84 },
        { productId: 'prod-3', productName: 'Ube Cheesecake', revenue: 3800000, quantity: 76 },
        { productId: 'prod-4', productName: 'Mango Float Cake', revenue: 2500000, quantity: 100 },
        { productId: 'prod-5', productName: 'Black Forest Cake', revenue: 2200000, quantity: 55 },
      ],
      averageOrderValue: 83333,
    };
  },

  async getCustomerAnalytics(): Promise<CustomerAnalytics> {
    return {
      totalCustomers: 1250,
      newCustomers: 85,
      returningCustomers: 420,
      customerRetentionRate: 42.5,
      averageOrdersPerCustomer: 3.2,
      topCustomers: [
        { customerId: 'cust-1', customerName: 'Maria Santos', totalOrders: 24, totalSpent: 45000000, lastOrderDate: '2024-01-15' },
        { customerId: 'cust-2', customerName: 'Juan Dela Cruz', totalOrders: 18, totalSpent: 32000000, lastOrderDate: '2024-01-14' },
        { customerId: 'cust-3', customerName: 'Ana Reyes', totalOrders: 15, totalSpent: 28000000, lastOrderDate: '2024-01-13' },
        { customerId: 'cust-4', customerName: 'Pedro Garcia', totalOrders: 12, totalSpent: 22000000, lastOrderDate: '2024-01-12' },
        { customerId: 'cust-5', customerName: 'Lisa Cruz', totalOrders: 10, totalSpent: 18000000, lastOrderDate: '2024-01-11' },
      ],
      customersByRegistrationPeriod: [
        { period: 'Jan 2024', count: 85 },
        { period: 'Dec 2023', count: 72 },
        { period: 'Nov 2023', count: 68 },
        { period: 'Oct 2023', count: 75 },
        { period: 'Sep 2023', count: 80 },
      ],
    };
  },

  async getProductAnalytics(): Promise<ProductAnalytics> {
    return {
      topSellingProducts: [
        { productId: 'prod-1', productName: 'Classic Chocolate Cake', categoryName: 'Chocolate Cakes', quantitySold: 125, revenue: 5000000, averageRating: 4.8 },
        { productId: 'prod-2', productName: 'Red Velvet Cake', categoryName: 'Specialty Cakes', quantitySold: 84, revenue: 4200000, averageRating: 4.9 },
        { productId: 'prod-3', productName: 'Ube Cheesecake', categoryName: 'Filipino Favorites', quantitySold: 76, revenue: 3800000, averageRating: 4.7 },
        { productId: 'prod-4', productName: 'Mango Float Cake', categoryName: 'Filipino Favorites', quantitySold: 100, revenue: 2500000, averageRating: 4.6 },
        { productId: 'prod-5', productName: 'Black Forest Cake', categoryName: 'Chocolate Cakes', quantitySold: 55, revenue: 2200000, averageRating: 4.5 },
      ],
      worstSellingProducts: [
        { productId: 'prod-20', productName: 'Matcha Green Tea Cake', categoryName: 'Specialty Cakes', quantitySold: 3, revenue: 120000 },
        { productId: 'prod-21', productName: 'Durian Cheesecake', categoryName: 'Specialty Cakes', quantitySold: 5, revenue: 250000 },
        { productId: 'prod-22', productName: 'Coffee Walnut Cake', categoryName: 'Chocolate Cakes', quantitySold: 8, revenue: 320000 },
      ],
      productsByCategory: [
        { categoryName: 'Chocolate Cakes', productCount: 8, totalQuantitySold: 250, totalRevenue: 12000000 },
        { categoryName: 'Specialty Cakes', productCount: 6, totalQuantitySold: 180, totalRevenue: 10500000 },
        { categoryName: 'Filipino Favorites', productCount: 5, totalQuantitySold: 220, totalRevenue: 7000000 },
        { categoryName: 'Seasonal', productCount: 4, totalQuantitySold: 90, totalRevenue: 3500000 },
        { categoryName: 'Mini Cakes', productCount: 3, totalQuantitySold: 150, totalRevenue: 2000000 },
      ],
      inventoryStatus: [
        { productId: 'prod-1', productName: 'Classic Chocolate Cake', categoryName: 'Chocolate Cakes', availabilityStatus: 'Available' as const, totalOrdered: 125, revenue: 5000000 },
        { productId: 'prod-2', productName: 'Red Velvet Cake', categoryName: 'Specialty Cakes', availabilityStatus: 'Available' as const, totalOrdered: 84, revenue: 4200000 },
        { productId: 'prod-3', productName: 'Ube Cheesecake', categoryName: 'Filipino Favorites', availabilityStatus: 'Limited' as const, totalOrdered: 76, revenue: 3800000 },
      ],
    };
  },

  async getOrderAnalytics(): Promise<OrderAnalytics> {
    return {
      totalOrders: 420,
      ordersByStatus: [
        { status: 'Pending', count: 15, percentage: 3.6 },
        { status: 'Confirmed', count: 45, percentage: 10.7 },
        { status: 'Preparing', count: 85, percentage: 20.2 },
        { status: 'Ready for Pickup', count: 25, percentage: 6.0 },
        { status: 'Completed', count: 230, percentage: 54.8 },
        { status: 'Cancelled', count: 20, percentage: 4.8 },
      ],
      ordersByPeriod: [
        { period: 'Week 1', count: 95 },
        { period: 'Week 2', count: 102 },
        { period: 'Week 3', count: 98 },
        { period: 'Week 4', count: 125 },
      ],
      averageOrderValue: 83333,
      averagePreparationTime: 24.5,
      cancellationRate: 4.8,
      fulfillmentRate: 95.2,
    };
  },

  async getPickupAnalytics(): Promise<PickupAnalytics> {
    return {
      totalPickups: 380,
      pickupsByPeriod: [
        { period: 'Week 1', count: 85 },
        { period: 'Week 2', count: 92 },
        { period: 'Week 3', count: 88 },
        { period: 'Week 4', count: 115 },
      ],
      pickupsByTimeSlot: [
        { timeSlot: '08:00-09:00', count: 15, utilization: 0.6 },
        { timeSlot: '09:00-10:00', count: 25, utilization: 1.0 },
        { timeSlot: '10:00-11:00', count: 30, utilization: 1.2 },
        { timeSlot: '11:00-12:00', count: 28, utilization: 1.1 },
        { timeSlot: '12:00-13:00', count: 20, utilization: 0.8 },
        { timeSlot: '13:00-14:00', count: 18, utilization: 0.7 },
        { timeSlot: '14:00-15:00', count: 22, utilization: 0.9 },
        { timeSlot: '15:00-16:00', count: 25, utilization: 1.0 },
        { timeSlot: '16:00-17:00', count: 20, utilization: 0.8 },
        { timeSlot: '17:00-18:00', count: 12, utilization: 0.5 },
      ],
      averageOrdersPerSlot: 4.2,
      noShowRate: 2.1,
    };
  },
};

export default analyticsService;