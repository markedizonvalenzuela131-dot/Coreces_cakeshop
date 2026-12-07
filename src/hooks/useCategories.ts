// ============================================================================
// SweetCrumb Bakery - useCategories Hook
// Uses categoryService for data access (mock now, API ready)
// ============================================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { CakeCategory, CategoryFormData, PaginatedResponse, PaginationParams } from '@/types';
import { categoryService, type CategoryWithCount } from '@/services/categoryService';

export interface CategoryFilters {
  search?: string;
  sortBy?: 'name-asc' | 'name-desc' | 'order-asc' | 'order-desc' | 'product-count-desc';
}

export interface UseCategoriesResult {
  categories: CategoryWithCount[];
  filteredCategories: CategoryWithCount[];
  totalCount: number;
  filters: CategoryFilters;
  setFilters: (filters: Partial<CategoryFilters>) => void;
  getCategoryById: (id: string) => CategoryWithCount | undefined;
  getCategoryByIdAsync: (id: string) => Promise<CategoryWithCount | undefined>;
  getCategoryOptions: () => { value: string; label: string }[];
  clearFilters: () => void;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
  // Admin CRUD
  createCategory: (category: CategoryFormData) => Promise<CategoryWithCount>;
  updateCategory: (id: string, updates: Partial<CategoryFormData>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategories: (categoryOrders: Array<{ categoryId: string; sortOrder: number }>) => Promise<void>;
}

const DEFAULT_FILTERS: CategoryFilters = {
  search: '',
  sortBy: 'order-asc',
};

export function useCategories(): UseCategoriesResult {
  const [filters, setFiltersState] = useState<CategoryFilters>(DEFAULT_FILTERS);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  // Fetch categories from the API without replacing the current view during polling.
  const fetchCategories = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const response = await categoryService.getAllCategories();
      setCategories(response.map(category => ({
        ...category,
        isActive: category.isActive ?? true,
        productCount: category.productCount ?? 0,
      })));
      setError(null);
    } catch (err) {
      setError('Failed to load categories. Check that the API server is running.');
      if (!silent) console.error('Error fetching categories:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Load initially and keep admin category lists current across open tabs.
  useEffect(() => {
    void fetchCategories();
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchCategories(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchCategories]);

  // Apply filters
  const filteredCategories = useMemo(() => {
    const result = categories.filter((category) => {
      const matchesSearch =
        !filters.search ||
        category.categoryName.toLowerCase().includes(filters.search.toLowerCase()) ||
        category.description.toLowerCase().includes(filters.search.toLowerCase());
      return matchesSearch;
    });

    // Apply sorting
    switch (filters.sortBy) {
      case 'name-asc':
        result.sort((a, b) => a.categoryName.localeCompare(b.categoryName));
        break;
      case 'name-desc':
        result.sort((a, b) => b.categoryName.localeCompare(a.categoryName));
        break;
      case 'order-asc':
        result.sort((a, b) => a.sortOrder - b.sortOrder);
        break;
      case 'order-desc':
        result.sort((a, b) => b.sortOrder - a.sortOrder);
        break;
      case 'product-count-desc':
        result.sort((a, b) => (b.productCount || 0) - (a.productCount || 0));
        break;
    }

    return result;
  }, [categories, filters]);

  const totalCount = filteredCategories.length;

  const setFilters = useCallback((newFilters: Partial<CategoryFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters = Boolean(filters.search);

  // Synchronous version (read from loaded state)
  const getCategoryById = useCallback((id: string) => {
    return categories.find(c => c.categoryId === id);
  }, [categories]);

  // Async version (fetch from service)
  const getCategoryByIdAsync = useCallback(async (id: string) => {
    try {
      const category = await categoryService.getCategory(id);
      return {
        ...category,
        isActive: category.isActive ?? true,
        productCount: category.productCount ?? 0,
      };
    } catch {
      return undefined;
    }
  }, []);

  const getCategoryOptions = useCallback(() => {
    return categories.map((c) => ({ value: c.categoryId, label: c.categoryName }));
  }, [categories]);

  // Admin CRUD operations
  const createCategory = useCallback(
    async (categoryData: CategoryFormData): Promise<CategoryWithCount> => {
      try {
        const created = await categoryService.createCategory(categoryData);
        const category: CategoryWithCount = {
          ...created,
          isActive: created.isActive ?? true,
          productCount: created.productCount ?? 0,
        };
        setCategories(prev => [...prev, category]);
        return category;
      } catch (err) {
        console.error('Error creating category:', err);
        throw err;
      }
    },
    []
  );

  const updateCategory = useCallback(
    async (id: string, updates: Partial<CategoryFormData>) => {
      try {
        await categoryService.updateCategory(id, updates);
        // Update local state
        setCategories((prev) =>
          prev.map((category) =>
            category.categoryId === id
              ? { ...category, ...updates, updatedAt: new Date().toISOString() }
              : category
          )
        );
      } catch (err) {
        console.error('Error updating category:', err);
        throw err;
      }
    },
    []
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      try {
        await categoryService.deleteCategory(id);
        setCategories((prev) => prev.filter((category) => category.categoryId !== id));
      } catch (err) {
        console.error('Error deleting category:', err);
        throw err;
      }
    },
    []
  );

  const reorderCategories = useCallback(
    async (categoryOrders: Array<{ categoryId: string; sortOrder: number }>) => {
      try {
        await categoryService.reorderCategories(categoryOrders);
        setCategories((prev) => {
          const orderById = new Map(categoryOrders.map(item => [item.categoryId, item.sortOrder]));
          const updatedAt = new Date().toISOString();
          return prev.map(category => {
            const sortOrder = orderById.get(category.categoryId);
            return sortOrder === undefined
              ? category
              : { ...category, sortOrder, updatedAt };
          });
        });
      } catch (err) {
        console.error('Error reordering categories:', err);
        throw err;
      }
    },
    []
  );

  return {
    categories,
    filteredCategories,
    totalCount,
    filters,
    setFilters,
    getCategoryById,
    getCategoryByIdAsync,
    getCategoryOptions,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
  };
}