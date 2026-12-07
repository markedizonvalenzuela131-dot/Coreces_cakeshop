// ============================================================================
// SweetCrumb Bakery - useProducts Hook
// Uses the configured product service for data access.
// ============================================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { ProductRecord } from '@/data/mockData.types';
import type { AvailabilityStatus, PaginatedResponse, PaginationParams, FilterParams } from '@/types';
import { productService, realProductService } from '@/services/productService';

function toProductRecord(product: ProductRecord): ProductRecord {
  return {
    ...product,
    categoryName: product.categoryName || '',
    featured: product.featured ?? false,
    slug: product.slug || product.productName.toLowerCase().replace(/\s+/g, '-'),
    metaTitle: product.metaTitle || product.productName,
    metaDescription: product.metaDescription || product.description,
  };
}

export interface ProductFilters {
  search?: string;
  category?: string;
  availability?: AvailabilityStatus | '';
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'newest' | 'oldest' | 'popular';
}

interface ProductPaginationOptions {
  page: number;
  pageSize: number;
}

export interface UseProductsResult {
  products: ProductRecord[];
  filteredProducts: ProductRecord[];
  paginatedProducts: ProductRecord[];
  categories: Array<{ categoryId: string; categoryName: string }>;
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filters: ProductFilters;
  setFilters: (filters: Partial<ProductFilters>) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  // Synchronous versions (read from loaded state)
  getProductById: (id: string) => ProductRecord | undefined;
  getProductsByCategory: (categoryId: string) => ProductRecord[];
  getAvailableProducts: () => ProductRecord[];
  getFeaturedProducts: (limit?: number) => ProductRecord[];
  // Async versions (fetch from service)
  getProductByIdAsync: (id: string) => Promise<ProductRecord | undefined>;
  getProductsByCategoryAsync: (categoryId: string) => Promise<ProductRecord[]>;
  getAvailableProductsAsync: () => Promise<ProductRecord[]>;
  getFeaturedProductsAsync: (limit?: number) => Promise<ProductRecord[]>;
  clearFilters: () => void;
  refresh: () => Promise<void>;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
}

type NewProductInput = Omit<ProductRecord, 'productId' | 'dateAdded' | 'lastUpdated'> & {
  productId?: string;
};

const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  category: '',
  availability: '',
  featured: false,
  minPrice: undefined,
  maxPrice: undefined,
  sortBy: 'newest',
};

const DEFAULT_PAGE_SIZE = 12;

function useProductCatalog(
  productOverrides: ProductRecord[] = [],
  deletedProductIds: string[] = [],
  autoRefresh = false,
  service = productService
): UseProductsResult {
  const [filters, setFiltersState] = useState<ProductFilters>(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState<ProductPaginationOptions>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<Array<{ categoryId: string; categoryName: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  // Fetch products from the API; background polls keep the current view usable.
  const fetchProducts = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const params: PaginationParams & FilterParams = {
        page: 1,
        pageSize: 100, // Get all for client-side filtering
        search: filters.search || undefined,
        categoryId: filters.category || undefined,
        availabilityStatus: filters.availability || undefined,
        featured: filters.featured || undefined,
        priceMin: filters.minPrice,
        priceMax: filters.maxPrice,
      };
      const [response, nextCategories] = await Promise.all([
        service.getProducts(params),
        service.getCategories(),
      ]);
      setProducts(response.items.map(product => toProductRecord(product as ProductRecord)));
      setCategories(nextCategories);
      setError(null);
    } catch (err) {
      setError('Failed to load products. Check that the API server is running.');
      if (!silent) console.error('Error fetching products:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [filters.search, filters.category, filters.availability, filters.featured, filters.minPrice, filters.maxPrice, service]);

  // Load data on mount and when filters change.
  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  // Admin catalog views poll quietly; customer catalog views remain on-demand.
  useEffect(() => {
    if (!autoRefresh) return;

    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchProducts(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [autoRefresh, fetchProducts]);

  const catalogProducts = useMemo(() => {
    const productMap = new Map(products.map(product => [product.productId, product]));
    deletedProductIds.forEach(id => productMap.delete(id));
    productOverrides.forEach(product => productMap.set(product.productId, product));
    return Array.from(productMap.values());
  }, [products, productOverrides, deletedProductIds]);

  // Apply filters (client-side for now, can move to server-side later)
  const filteredProducts = useMemo(() => {
    return catalogProducts.filter((product) => {
      const matchesSearch =
        !filters.search ||
        product.productName.toLowerCase().includes(filters.search.toLowerCase()) ||
        product.description.toLowerCase().includes(filters.search.toLowerCase()) ||
        product.categoryName.toLowerCase().includes(filters.search.toLowerCase());

      const matchesCategory = !filters.category || product.categoryId === filters.category;

      const matchesAvailability = !filters.availability || product.availabilityStatus === filters.availability;

      const matchesFeatured = !filters.featured || product.featured === true;

      const matchesMinPrice = filters.minPrice === undefined || product.price >= filters.minPrice;
      const matchesMaxPrice = filters.maxPrice === undefined || product.price <= filters.maxPrice;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability &&
        matchesFeatured &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });
  }, [catalogProducts, filters]);

  // Apply sorting
  const sortedProducts = useMemo(() => {
    const sorted = [...filteredProducts];
    switch (filters.sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => a.productName.localeCompare(b.productName));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.productName.localeCompare(a.productName));
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'popular':
        sorted.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime());
        break;
      case 'newest':
      default:
        sorted.sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
    }
    return sorted;
  }, [filteredProducts, filters.sortBy]);

  // Pagination
  const totalCount = sortedProducts.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedProducts.slice(start, start + pagination.pageSize);
  }, [sortedProducts, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<ProductFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const setPage = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page: Math.max(1, Math.min(page, totalPages || 1)) }));
  }, [totalPages]);

  const setPageSize = useCallback((pageSize: number) => {
    setPagination((prev) => ({ ...prev, pageSize, page: 1 }));
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.category ||
    filters.availability ||
    filters.featured ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined
  );

  // Synchronous versions (read from loaded state)
  const getProductById = useCallback((id: string) => {
    return catalogProducts.find(p => p.productId === id);
  }, [catalogProducts]);

  const getProductsByCategory = useCallback((categoryId: string) => {
    return catalogProducts.filter(p => p.categoryId === categoryId);
  }, [catalogProducts]);

  const getAvailableProducts = useCallback(() => {
    return catalogProducts.filter(p => p.availabilityStatus === 'Available');
  }, [catalogProducts]);

  const getFeaturedProducts = useCallback((limit = 8) => {
    return catalogProducts.filter(p => p.featured).slice(0, limit);
  }, [catalogProducts]);

  // Async versions (fetch from service)
  const getProductByIdAsync = useCallback(async (id: string) => {
    const loadedProduct = catalogProducts.find(product => product.productId === id);
    if (loadedProduct) return loadedProduct;

    try {
      return toProductRecord(await service.getProduct(id) as ProductRecord);
    } catch {
      return undefined;
    }
  }, [catalogProducts, service]);

  const getProductsByCategoryAsync = useCallback(async (categoryId: string) => {
    try {
      const response = await service.getProductsByCategory(categoryId);
      return response.items.map(product => toProductRecord(product as ProductRecord));
    } catch {
      return [];
    }
  }, [service]);

  const getAvailableProductsAsync = useCallback(async () => {
    try {
      const response = await service.getProducts({ availabilityStatus: 'Available', page: 1, pageSize: 100 });
      return response.items.map(product => toProductRecord(product as ProductRecord));
    } catch {
      return [];
    }
  }, [service]);

  const getFeaturedProductsAsync = useCallback(async (limit = 8) => {
    try {
      const response = await service.getFeaturedProducts(limit);
      return response.map(product => toProductRecord(product as ProductRecord));
    } catch (error) {
      // Preserve original error for debugging
      if (error instanceof Error) throw error;
      throw new Error('Failed to load featured products.');
    }
  }, [catalogProducts, service]);

  return {
    products: catalogProducts,
    filteredProducts: sortedProducts,
    paginatedProducts,
    categories,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    getProductById,
    getProductsByCategory,
    getAvailableProducts,
    getFeaturedProducts,
    getProductByIdAsync,
    getProductsByCategoryAsync,
    getAvailableProductsAsync,
    getFeaturedProductsAsync,
    clearFilters,
    refresh: fetchProducts,
    hasActiveFilters,
    isLoading,
    error,
  };
}

export function useProducts(): UseProductsResult {
  return useProductCatalog();
}

// Admin-specific hook with CRUD operations (uses real API)
export function useAdminProducts(): UseProductsResult & {
  createProduct: (product: NewProductInput) => Promise<ProductRecord>;
  updateProduct: (id: string, updates: Partial<ProductRecord>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  toggleFeatured: (id: string) => Promise<void>;
} {
  const [isMutating, setIsMutating] = useState(false);

  // Use a separate catalog that fetches from real API
  const base = useProductCatalog([], [], true, realProductService);

  const createProduct = useCallback(
    async (productData: NewProductInput): Promise<ProductRecord> => {
      setIsMutating(true);
      try {
        const newProduct = await realProductService.createProduct(productData);
        await base.refresh();
        return toProductRecord(newProduct as ProductRecord);
      } finally {
        setIsMutating(false);
      }
    },
    [base.refresh]
  );

  const updateProduct = useCallback(async (id: string, updates: Partial<ProductRecord>) => {
    setIsMutating(true);
    try {
      const currentProduct = base.products.find(product => product.productId === id);
      if (!currentProduct) throw new Error(`Product "${id}" was not found`);
      await realProductService.updateProduct(id, updates);
      await base.refresh();
    } finally {
      setIsMutating(false);
    }
  }, [base.products, base.refresh]);

  const deleteProduct = useCallback(async (id: string) => {
    setIsMutating(true);
    try {
      await realProductService.deleteProduct(id);
      await base.refresh();
    } finally {
      setIsMutating(false);
    }
  }, [base.refresh]);

  const toggleFeatured = useCallback(async (id: string) => {
    const product = base.products.find(item => item.productId === id);
    if (!product) throw new Error(`Product "${id}" was not found`);
    await updateProduct(id, { featured: !product.featured });
  }, [base.products, updateProduct]);

  return {
    ...base,
    createProduct,
    updateProduct,
    deleteProduct,
    toggleFeatured,
    isLoading: base.isLoading || isMutating,
  };
}