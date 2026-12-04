// ============================================================================
// CorecesCake Bakery - Product Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { CakeProduct, CakeProductFormData, ProductCardData, PaginatedResponse, PaginationParams, FilterParams } from '@/types';

// -----------------------------------------------------------------------------
// Product Service
// -----------------------------------------------------------------------------

export const productService = {
  // Get all products with pagination and filtering
  async getProducts(
    params?: PaginationParams & FilterParams
  ): Promise<PaginatedResponse<CakeProduct>> {
    const response = await api.getPaginated<CakeProduct>(API_ENDPOINTS.PRODUCTS.LIST, params);
    return response.data!;
  },

  // Get product by ID
  async getProduct(id: string): Promise<CakeProduct> {
    const response = await api.get<CakeProduct>(API_ENDPOINTS.PRODUCTS.DETAIL(id));
    return response.data!;
  },

  // Get product for display (ProductCardData)
  async getProductCard(id: string): Promise<ProductCardData> {
    const response = await api.get<ProductCardData>(`${API_ENDPOINTS.PRODUCTS.DETAIL(id)}/card`);
    return response.data!;
  },

  // Search products
  async searchProducts(
    query: string,
    params?: PaginationParams & FilterParams
  ): Promise<PaginatedResponse<CakeProduct>> {
    const response = await api.getPaginated<CakeProduct>(API_ENDPOINTS.PRODUCTS.SEARCH, {
      ...params,
      search: query,
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
    });
    return response.data!;
  },

  // Get products by category
  async getProductsByCategory(
    categoryId: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<CakeProduct>> {
    const response = await api.getPaginated<CakeProduct>(API_ENDPOINTS.PRODUCTS.LIST, {
      ...params,
      categoryId,
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
    });
    return response.data!;
  },

  // Get featured products
  async getFeaturedProducts(limit = 8): Promise<CakeProduct[]> {
    const response = await api.get<CakeProduct[]>(`${API_ENDPOINTS.PRODUCTS.LIST}/featured`, {
      params: { limit },
    });
    return response.data!;
  },

  // Get new arrivals
  async getNewArrivals(limit = 8): Promise<CakeProduct[]> {
    const response = await api.get<CakeProduct[]>(`${API_ENDPOINTS.PRODUCTS.LIST}/new-arrivals`, {
      params: { limit },
    });
    return response.data!;
  },

  // Get best sellers
  async getBestSellers(limit = 8): Promise<CakeProduct[]> {
    const response = await api.get<CakeProduct[]>(`${API_ENDPOINTS.PRODUCTS.LIST}/best-sellers`, {
      params: { limit },
    });
    return response.data!;
  },

  // Create product (admin)
  async createProduct(data: CakeProductFormData): Promise<CakeProduct> {
    const response = await api.post<CakeProduct>(API_ENDPOINTS.PRODUCTS.LIST, data);
    return response.data!;
  },

  // Update product (admin)
  async updateProduct(id: string, data: Partial<CakeProductFormData>): Promise<CakeProduct> {
    const response = await api.patch<CakeProduct>(API_ENDPOINTS.PRODUCTS.DETAIL(id), data);
    return response.data!;
  },

  // Delete product (admin)
  async deleteProduct(id: string): Promise<void> {
    await api.delete(API_ENDPOINTS.PRODUCTS.DETAIL(id));
  },

  // Update product availability (admin)
  async updateAvailability(id: string, availabilityStatus: string): Promise<CakeProduct> {
    const response = await api.patch<CakeProduct>(API_ENDPOINTS.PRODUCTS.DETAIL(id), {
      availabilityStatus,
    });
    return response.data!;
  },

  // Upload product image
  async uploadProductImage(productId: string, file: File): Promise<{ imageUrl: string }> {
    const response = await api.upload<{ imageUrl: string }>(
      `${API_ENDPOINTS.PRODUCTS.DETAIL(productId)}/images`,
      file
    );
    return response.data!;
  },

  // Delete product image
  async deleteProductImage(productId: string, imageUrl: string): Promise<void> {
    await api.delete(`${API_ENDPOINTS.PRODUCTS.DETAIL(productId)}/images`, {
      params: { imageUrl },
    });
  },

  // Get all categories
  async getCategories(): Promise<Array<{ categoryId: string; categoryName: string }>> {
    const response = await api.get<Array<{ categoryId: string; categoryName: string }>>(
      `${API_ENDPOINTS.PRODUCTS.CATEGORIES}/all`
    );
    return response.data!;
  },

  // Get category by ID
  async getCategory(id: string): Promise<{ categoryId: string; categoryName: string; description: string }> {
    const response = await api.get<{ categoryId: string; categoryName: string; description: string }>(
      API_ENDPOINTS.PRODUCTS.CATEGORY(id)
    );
    return response.data!;
  },

  // Create category (admin)
  async createCategory(data: { categoryName: string; description: string; sortOrder: number }): Promise<{ categoryId: string; categoryName: string }> {
    const response = await api.post<{ categoryId: string; categoryName: string }>(
      API_ENDPOINTS.PRODUCTS.CATEGORIES,
      data
    );
    return response.data!;
  },

  // Update category (admin)
  async updateCategory(
    id: string,
    data: { categoryName: string; description: string; sortOrder: number }
  ): Promise<{ categoryId: string; categoryName: string }> {
    const response = await api.patch<{ categoryId: string; categoryName: string }>(
      API_ENDPOINTS.PRODUCTS.CATEGORY(id),
      data
    );
    return response.data!;
  },

  // Delete category (admin)
  async deleteCategory(id: string): Promise<void> {
    await api.delete(API_ENDPOINTS.PRODUCTS.CATEGORY(id));
  },
};

// -----------------------------------------------------------------------------
// Mock Data Fallback (for development)
// -----------------------------------------------------------------------------

import { MOCK_PRODUCTS, MOCK_CATEGORIES } from '@/data/mockData';
import type { ProductRecord, CategoryRecord } from '@/data/mockData.types';
import { getPersistedCollection } from '@/utils/adminStore';

export const mockProductService = {
  async getProducts(params?: PaginationParams & FilterParams): Promise<PaginatedResponse<CakeProduct>> {
    let filtered = [...MOCK_PRODUCTS];

    if (params?.search) {
      const search = params.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.productName.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search)
      );
    }

    if (params?.categoryId) {
      filtered = filtered.filter((p) => p.categoryId === params.categoryId);
    }

    if (params?.availabilityStatus) {
      filtered = filtered.filter((p) => p.availabilityStatus === params.availabilityStatus);
    }

    if (params?.featured) {
      filtered = filtered.filter((p) => p.featured === true);
    }

    if (params?.priceMin !== undefined) {
      filtered = filtered.filter((p) => p.price >= params.priceMin!);
    }

    if (params?.priceMax !== undefined) {
      filtered = filtered.filter((p) => p.price <= params.priceMax!);
    }

    const page = params?.page || 1;
    const pageSize = params?.pageSize || 12;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;

    return {
      items: filtered.slice(start, end),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.ceil(filtered.length / pageSize),
    };
  },

  async getProduct(id: string): Promise<CakeProduct> {
    const product = MOCK_PRODUCTS.find((p: ProductRecord) => p.productId === id);
    if (!product) throw new Error('Product not found');
    return product;
  },

  async getProductsByCategory(categoryId: string, params?: PaginationParams): Promise<PaginatedResponse<CakeProduct>> {
    const filtered = MOCK_PRODUCTS.filter((p: ProductRecord) => p.categoryId === categoryId);
    const page = params?.page || 1;
    const pageSize = params?.pageSize || 12;
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.ceil(filtered.length / pageSize),
    };
  },

  async getCategories(): Promise<Array<{ categoryId: string; categoryName: string }>> {
    return getPersistedCollection<CategoryRecord>('categories', MOCK_CATEGORIES)
      .map(category => ({ categoryId: category.categoryId, categoryName: category.categoryName }));
  },
};

export default productService;