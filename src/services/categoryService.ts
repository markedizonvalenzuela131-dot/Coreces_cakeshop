// ============================================================================
// CorecesCake Bakery - Category Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { PaginatedResponse, PaginationParams } from '@/types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface CakeCategory {
  categoryId: string;
  categoryName: string;
  description: string;
  sortOrder: number;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
}

export interface CategoryWithCount extends CakeCategory {
  productCount: number;
}

export interface CategoryFormData {
  categoryName: string;
  description: string;
  sortOrder: number;
  imageUrl?: string;
  isActive: boolean;
}

// -----------------------------------------------------------------------------
// Category Service
// -----------------------------------------------------------------------------

export const categoryService = {
  // Get all categories
  async getCategories(params?: PaginationParams): Promise<PaginatedResponse<CakeCategory>> {
    const response = await api.getPaginated<CakeCategory>(API_ENDPOINTS.PRODUCTS.CATEGORIES, params);
    return response.data!;
  },

  // Get all categories (flat list, no pagination)
  async getAllCategories(): Promise<CakeCategory[]> {
    const response = await api.get<CakeCategory[]>(`${API_ENDPOINTS.PRODUCTS.CATEGORIES}/all`);
    return response.data!;
  },

  // Get category by ID
  async getCategory(id: string): Promise<CakeCategory> {
    const response = await api.get<CakeCategory>(API_ENDPOINTS.PRODUCTS.CATEGORY(id));
    return response.data!;
  },

  // Get category with products
  async getCategoryWithProducts(
    id: string,
    params?: PaginationParams
  ): Promise<{
    category: CakeCategory;
    products: PaginatedResponse<{
      productId: string;
      productName: string;
      price: number;
      imageReference: string;
      availabilityStatus: string;
    }>;
  }> {
    const response = await api.get<{
      category: CakeCategory;
      products: PaginatedResponse<{
        productId: string;
        productName: string;
        price: number;
        imageReference: string;
        availabilityStatus: string;
      }>;
    }>(`${API_ENDPOINTS.PRODUCTS.CATEGORY(id)}/products`, { params });
    return response.data!;
  },

  // Create category (admin)
  async createCategory(data: CategoryFormData): Promise<CakeCategory> {
    const response = await api.post<CakeCategory>(API_ENDPOINTS.PRODUCTS.CATEGORIES, data);
    return response.data!;
  },

  // Update category (admin)
  async updateCategory(id: string, data: Partial<CategoryFormData>): Promise<CakeCategory> {
    const response = await api.patch<CakeCategory>(API_ENDPOINTS.PRODUCTS.CATEGORY(id), data);
    return response.data!;
  },

  // Delete category (admin)
  async deleteCategory(id: string): Promise<void> {
    await api.delete(API_ENDPOINTS.PRODUCTS.CATEGORY(id));
  },

  // Reorder categories (admin)
  async reorderCategories(categoryOrders: Array<{ categoryId: string; sortOrder: number }>): Promise<void> {
    await api.patch(`${API_ENDPOINTS.PRODUCTS.CATEGORIES}/reorder`, { categoryOrders });
  },

  // Upload category image
  async uploadCategoryImage(categoryId: string, file: File): Promise<{ imageUrl: string }> {
    const response = await api.upload<{ imageUrl: string }>(
      `${API_ENDPOINTS.PRODUCTS.CATEGORY(categoryId)}/image`,
      file
    );
    return response.data!;
  },

  // Delete category image
  async deleteCategoryImage(categoryId: string): Promise<void> {
    await api.delete(`${API_ENDPOINTS.PRODUCTS.CATEGORY(categoryId)}/image`);
  },

  // Get category statistics (admin)
  async getCategoryStats(): Promise<Array<{
    categoryId: string;
    categoryName: string;
    productCount: number;
    totalRevenue: number;
    averagePrice: number;
  }>> {
    const response = await api.get<Array<{
      categoryId: string;
      categoryName: string;
      productCount: number;
      totalRevenue: number;
      averagePrice: number;
    }>>(`${API_ENDPOINTS.ADMIN.STATS}/categories`);
    return response.data!;
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

import { MOCK_CATEGORIES, MOCK_PRODUCTS } from '@/data/mockData';
import type { CategoryRecord } from '@/data/mockData.types';
import { getPersistedCollection, savePersistedCollection } from '@/utils/adminStore';

function getMockCategories(): CategoryRecord[] {
  return getPersistedCollection('categories', MOCK_CATEGORIES);
}

function toCategoryWithCount(category: CategoryRecord): CategoryWithCount {
  return {
    ...category,
    isActive: category.isActive ?? true,
    productCount: MOCK_PRODUCTS.filter(product => product.categoryId === category.categoryId).length,
  };
}

export const mockCategoryService = {
  async getCategories(params?: PaginationParams): Promise<PaginatedResponse<CategoryWithCount>> {
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 10;
    const start = (page - 1) * pageSize;
    const categoriesWithCount = getMockCategories().map(toCategoryWithCount);

    return {
      items: categoriesWithCount.slice(start, start + pageSize),
      total: categoriesWithCount.length,
      page,
      pageSize,
      totalPages: Math.ceil(categoriesWithCount.length / pageSize),
    };
  },

  async getAllCategories(): Promise<CategoryWithCount[]> {
    return getMockCategories().map(toCategoryWithCount);
  },

  async getCategory(id: string): Promise<CategoryWithCount> {
    const category = getMockCategories().find(c => c.categoryId === id);
    if (!category) throw new Error('Category not found');
    return toCategoryWithCount(category);
  },

  // Admin CRUD operations (mock implementations)
  async createCategory(data: CategoryFormData): Promise<CategoryWithCount> {
    const categories = getMockCategories();
    if (categories.some(category => category.categoryName.toLowerCase() === data.categoryName.trim().toLowerCase())) {
      throw new Error('A category with this name already exists');
    }
    const newCategory: CategoryWithCount = {
      categoryId: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      categoryName: data.categoryName.trim(),
      description: data.description,
      sortOrder: data.sortOrder,
      imageUrl: data.imageUrl,
      isActive: data.isActive,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      productCount: 0,
    };
    savePersistedCollection('categories', [...categories, newCategory]);
    return newCategory;
  },

  async updateCategory(id: string, data: Partial<CategoryFormData>): Promise<CategoryWithCount> {
    const categories = getMockCategories();
    const category = categories.find(item => item.categoryId === id);
    if (!category) throw new Error('Category not found');
    if (data.categoryName && categories.some(item =>
      item.categoryId !== id && item.categoryName.toLowerCase() === data.categoryName!.trim().toLowerCase()
    )) {
      throw new Error('A category with this name already exists');
    }
    const updatedCategory = {
      ...category,
      ...data,
      categoryName: data.categoryName?.trim() ?? category.categoryName,
      updatedAt: new Date().toISOString(),
    };
    savePersistedCollection('categories', categories.map(item => item.categoryId === id ? updatedCategory : item));
    return toCategoryWithCount(updatedCategory);
  },

  async deleteCategory(id: string): Promise<void> {
    const categories = getMockCategories();
    if (!categories.some(category => category.categoryId === id)) throw new Error('Category not found');
    savePersistedCollection('categories', categories.filter(category => category.categoryId !== id));
  },

  async reorderCategories(categoryOrders: Array<{ categoryId: string; sortOrder: number }>): Promise<void> {
    const orderById = new Map(categoryOrders.map(item => [item.categoryId, item.sortOrder]));
    const updatedAt = new Date().toISOString();
    const categories = getMockCategories().map(category => {
      const sortOrder = orderById.get(category.categoryId);
      return sortOrder === undefined ? category : { ...category, sortOrder, updatedAt };
    });
    savePersistedCollection('categories', categories);
  },

  async getCategoryStats() {
    return getMockCategories().map((cat: CategoryRecord) => ({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      productCount: MOCK_PRODUCTS.filter(product => product.categoryId === cat.categoryId).length,
      totalRevenue: 0,
      averagePrice: 0,
    }));
  },
};

export default categoryService;