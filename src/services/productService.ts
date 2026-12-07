// ============================================================================
// CorecesCake Bakery - Product Service
// ============================================================================

import { api, API_ENDPOINTS } from './api';
import type { CakeProduct, CakeProductFormData, ProductCardData, PaginatedResponse, PaginationParams, FilterParams, AvailabilityStatus } from '@/types';
import { ENV } from '@/constants/config';
import { getPersistedCollection, savePersistedCollection } from '@/utils/adminStore';
import { MOCK_PRODUCTS, MOCK_CATEGORIES } from '@/data/mockData';
import type { ProductRecord, CategoryRecord } from '@/data/mockData.types';

// -----------------------------------------------------------------------------
// Real API Product Service
// -----------------------------------------------------------------------------

export const realProductService = {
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
// Mock Product Service (with localStorage persistence)
// -----------------------------------------------------------------------------

const PRODUCTS_STORAGE_KEY = 'products';
const REMOVED_DEMO_PRODUCT_IDS = new Set([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'prod-001',
  'prod-002',
  'prod-003',
  'prod-004',
  'prod-005',
  'prod-006',
  'prod-007',
  'prod-008',
  'prod-009',
]);

function getStoredProducts(): ProductRecord[] {
  return getPersistedCollection<ProductRecord>(PRODUCTS_STORAGE_KEY, MOCK_PRODUCTS)
    .filter(product => !REMOVED_DEMO_PRODUCT_IDS.has(product.productId));
}

function saveStoredProducts(products: ProductRecord[]): void {
  savePersistedCollection(PRODUCTS_STORAGE_KEY, products);
}

function getStoredCategories(): CategoryRecord[] {
  return getPersistedCollection<CategoryRecord>('categories', MOCK_CATEGORIES);
}

function saveStoredCategories(categories: CategoryRecord[]): void {
  savePersistedCollection('categories', categories);
}

export const mockProductService = {
  // Get all products with pagination and filtering
  async getProducts(
    params?: PaginationParams & FilterParams
  ): Promise<PaginatedResponse<CakeProduct>> {
    let filtered = [...getStoredProducts()];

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
    const product = getStoredProducts().find((p: ProductRecord) => p.productId === id);
    if (!product) throw new Error('Product not found');
    return product;
  },

  async getProductsByCategory(categoryId: string, params?: PaginationParams): Promise<PaginatedResponse<CakeProduct>> {
    const filtered = getStoredProducts().filter((p: ProductRecord) => p.categoryId === categoryId);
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
    return getStoredCategories()
      .map(category => ({ categoryId: category.categoryId, categoryName: category.categoryName }));
  },

  // Admin operations with localStorage persistence
  async createProduct(data: CakeProductFormData): Promise<CakeProduct> {
    const products = getStoredProducts();
    const newId = String(Math.max(0, ...products.map(p => parseInt(p.productId) || 0)) + 1);
    const newProduct: ProductRecord = {
      productId: newId,
      productName: data.productName,
      description: data.description,
      price: data.price,
      categoryId: data.categoryId,
      categoryName: '', // Will be filled by caller if needed
      imageReference: data.imageReference || '/placeholder-cake.svg',
      availabilityStatus: data.availabilityStatus,
      featured: false,
      images: [],
      slug: data.productName.toLowerCase().replace(/\s+/g, '-'),
      metaTitle: data.productName,
      metaDescription: data.description,
      dateAdded: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    products.push(newProduct);
    saveStoredProducts(products);
    return newProduct;
  },

  async updateProduct(id: string, data: Partial<CakeProductFormData>): Promise<CakeProduct> {
    const products = getStoredProducts();
    const index = products.findIndex(p => p.productId === id);
    if (index === -1) throw new Error('Product not found');

    const updatedProduct = {
      ...products[index],
      ...data,
      lastUpdated: new Date().toISOString(),
    };
    products[index] = updatedProduct;
    saveStoredProducts(products);
    return updatedProduct;
  },

  async deleteProduct(id: string): Promise<void> {
    const products = getStoredProducts();
    const filtered = products.filter(p => p.productId !== id);
    saveStoredProducts(filtered);
  },

  async updateAvailability(id: string, availabilityStatus: AvailabilityStatus): Promise<CakeProduct> {
    return this.updateProduct(id, { availabilityStatus });
  },

  // Get featured products (mock implementation)
  async getFeaturedProducts(limit = 8): Promise<CakeProduct[]> {
    const products = getStoredProducts()
      .filter(p => p.featured)
      .slice(0, limit);
    return products;
  },

  // Categories admin operations
  async createCategory(data: { categoryName: string; description: string; sortOrder: number }): Promise<{ categoryId: string; categoryName: string }> {
    const categories = getStoredCategories();
    const newId = String(Math.max(0, ...categories.map(c => parseInt(c.categoryId) || 0)) + 1);
    const newCategory: CategoryRecord = {
      categoryId: newId,
      categoryName: data.categoryName,
      description: data.description,
      sortOrder: data.sortOrder,
      imageUrl: '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      productCount: 0,
    };
    categories.push(newCategory);
    saveStoredCategories(categories);
    return { categoryId: newId, categoryName: data.categoryName };
  },

  async updateCategory(
    id: string,
    data: { categoryName: string; description: string; sortOrder: number }
  ): Promise<{ categoryId: string; categoryName: string }> {
    const categories = getStoredCategories();
    const index = categories.findIndex(c => c.categoryId === id);
    if (index === -1) throw new Error('Category not found');

    const updatedCategory = { ...categories[index], ...data };
    categories[index] = updatedCategory;
    saveStoredCategories(categories);
    return { categoryId: id, categoryName: data.categoryName };
  },

  async deleteCategory(id: string): Promise<void> {
    const categories = getStoredCategories();
    const filtered = categories.filter(c => c.categoryId !== id);
    saveStoredCategories(filtered);
  },
};

// -----------------------------------------------------------------------------
// Service Factory - Returns appropriate service based on ENABLE_MOCK_DATA
// -----------------------------------------------------------------------------

export const productService = ENV.ENABLE_MOCK_DATA ? mockProductService : realProductService;

export default productService;