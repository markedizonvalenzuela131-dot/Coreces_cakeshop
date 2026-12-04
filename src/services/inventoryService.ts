// ============================================================================
// CorecesCake Bakery - Inventory Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { PaginatedResponse, PaginationParams, FilterParams } from '@/types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface InventoryItem {
  inventoryId: string;
  productId: string;
  productName: string;
  categoryName: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  maxStockLevel: number;
  unitCost: number;
  lastRestocked: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Discontinued';
}

export interface StockAdjustment {
  adjustmentId: string;
  productId: string;
  productName: string;
  adjustmentType: 'increase' | 'decrease' | 'set';
  quantity: number;
  reason: string;
  adjustedBy: string;
  adjustedAt: string;
}

export interface InventoryAlert {
  productId: string;
  productName: string;
  currentStock: number;
  reorderLevel: number;
  severity: 'info' | 'warning' | 'critical';
}

// -----------------------------------------------------------------------------
// Inventory Service
// -----------------------------------------------------------------------------

export const inventoryService = {
  // Get all inventory items
  async getInventory(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<InventoryItem>> {
    const response = await api.getPaginated<InventoryItem>(API_ENDPOINTS.INVENTORY.LIST, params);
    return response.data!;
  },

  // Get inventory item by ID
  async getInventoryItem(id: string): Promise<InventoryItem> {
    const response = await api.get<InventoryItem>(API_ENDPOINTS.INVENTORY.DETAIL(id));
    return response.data!;
  },

  // Get low stock items
  async getLowStockItems(): Promise<InventoryItem[]> {
    const response = await api.get<InventoryItem[]>(API_ENDPOINTS.INVENTORY.LOW_STOCK);
    return response.data!;
  },

  // Get inventory alerts
  async getInventoryAlerts(): Promise<InventoryAlert[]> {
    const response = await api.get<InventoryAlert[]>(`${API_ENDPOINTS.INVENTORY.LIST}/alerts`);
    return response.data!;
  },

  // Adjust stock (admin)
  async adjustStock(data: {
    productId: string;
    adjustmentType: 'increase' | 'decrease' | 'set';
    quantity: number;
    reason: string;
  }): Promise<InventoryItem> {
    const response = await api.post<InventoryItem>(API_ENDPOINTS.INVENTORY.ADJUST, data);
    return response.data!;
  },

  // Bulk adjust stock
  async bulkAdjustStock(adjustments: Array<{
    productId: string;
    adjustmentType: 'increase' | 'decrease' | 'set';
    quantity: number;
    reason: string;
  }>): Promise<InventoryItem[]> {
    const response = await api.post<InventoryItem[]>(`${API_ENDPOINTS.INVENTORY.ADJUST}/bulk`, { adjustments });
    return response.data!;
  },

  // Get stock adjustment history
  async getStockHistory(
    productId: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<StockAdjustment>> {
    const response = await api.getPaginated<StockAdjustment>(
      `${API_ENDPOINTS.INVENTORY.DETAIL(productId)}/history`,
      params
    );
    return response.data!;
  },

  // Set reorder level
  async setReorderLevel(productId: string, reorderLevel: number): Promise<InventoryItem> {
    const response = await api.patch<InventoryItem>(API_ENDPOINTS.INVENTORY.DETAIL(productId), {
      reorderLevel,
    });
    return response.data!;
  },

  // Set max stock level
  async setMaxStockLevel(productId: string, maxStockLevel: number): Promise<InventoryItem> {
    const response = await api.patch<InventoryItem>(API_ENDPOINTS.INVENTORY.DETAIL(productId), {
      maxStockLevel,
    });
    return response.data!;
  },

  // Get inventory valuation
  async getInventoryValuation(): Promise<{
    totalValue: number;
    totalItems: number;
    byCategory: Array<{ categoryName: string; value: number; itemCount: number }>;
  }> {
    const response = await api.get<{
      totalValue: number;
      totalItems: number;
      byCategory: Array<{ categoryName: string; value: number; itemCount: number }>;
    }>(`${API_ENDPOINTS.INVENTORY.LIST}/valuation`);
    return response.data!;
  },

  // Export inventory report
  async exportInventoryReport(params?: FilterParams): Promise<Blob> {
    const response = await fetch(
      `${API_ENDPOINTS.INVENTORY.LIST}/export${new URLSearchParams(params as Record<string, string>).toString()}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('corecescake_auth_token')}`,
        },
      }
    );
    return response.blob();
  },

  // Get products needing reorder
  async getProductsNeedingReorder(): Promise<Array<{
    productId: string;
    productName: string;
    currentStock: number;
    reorderLevel: number;
    suggestedOrderQuantity: number;
  }>> {
    const response = await api.get<Array<{
      productId: string;
      productName: string;
      currentStock: number;
      reorderLevel: number;
      suggestedOrderQuantity: number;
    }>>(`${API_ENDPOINTS.INVENTORY.LIST}/reorder`);
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

export const mockInventoryService = {
  async getInventory(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<InventoryItem>> {
    const mockItems: InventoryItem[] = [
      {
        inventoryId: 'inv-1',
        productId: 'prod-1',
        productName: 'Classic Chocolate Cake',
        categoryName: 'Chocolate Cakes',
        currentStock: 25,
        reservedStock: 3,
        availableStock: 22,
        reorderLevel: 10,
        maxStockLevel: 50,
        unitCost: 15000, // in cents
        lastRestocked: '2024-01-15T10:00:00Z',
        status: 'In Stock',
      },
      {
        inventoryId: 'inv-2',
        productId: 'prod-2',
        productName: 'Red Velvet Cake',
        categoryName: 'Specialty Cakes',
        currentStock: 8,
        reservedStock: 2,
        availableStock: 6,
        reorderLevel: 10,
        maxStockLevel: 30,
        unitCost: 18000,
        lastRestocked: '2024-01-10T10:00:00Z',
        status: 'Low Stock',
      },
      {
        inventoryId: 'inv-3',
        productId: 'prod-3',
        productName: 'Ube Cheesecake',
        categoryName: 'Filipino Favorites',
        currentStock: 0,
        reservedStock: 0,
        availableStock: 0,
        reorderLevel: 5,
        maxStockLevel: 20,
        unitCost: 20000,
        lastRestocked: '2024-01-05T10:00:00Z',
        status: 'Out of Stock',
      },
    ];

    let filtered = [...mockItems];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.productName.toLowerCase().includes(search) ||
          item.categoryName.toLowerCase().includes(search)
      );
    }

    if (params?.availabilityStatus) {
      filtered = filtered.filter((item) => item.status === params.availabilityStatus);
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

  async getLowStockItems(): Promise<InventoryItem[]> {
    const { items } = await this.getInventory();
    return items.filter((item) => item.status === 'Low Stock' || item.status === 'Out of Stock');
  },

  async getInventoryAlerts(): Promise<InventoryAlert[]> {
    const lowStockItems = await this.getLowStockItems();
    return lowStockItems.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      currentStock: item.currentStock,
      reorderLevel: item.reorderLevel,
      severity:
        item.status === 'Out of Stock' ? 'critical' : item.status === 'Low Stock' ? 'warning' : 'info',
    }));
  },

  async getInventoryValuation() {
    const { items } = await this.getInventory();
    const totalValue = items.reduce((sum, item) => sum + item.availableStock * item.unitCost, 0);
    const totalItems = items.reduce((sum, item) => sum + item.availableStock, 0);

    const byCategory = items.reduce((acc, item) => {
      const existing = acc.find((c) => c.categoryName === item.categoryName);
      if (existing) {
        existing.value += item.availableStock * item.unitCost;
        existing.itemCount += item.availableStock;
      } else {
        acc.push({
          categoryName: item.categoryName,
          value: item.availableStock * item.unitCost,
          itemCount: item.availableStock,
        });
      }
      return acc;
    }, [] as Array<{ categoryName: string; value: number; itemCount: number }>);

    return { totalValue, totalItems, byCategory };
  },
};

export default inventoryService;