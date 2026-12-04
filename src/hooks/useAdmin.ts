// ============================================================================
// CorecesCake Bakery - Admin Hooks
// Uses collectionService for real API access
// ============================================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type {
  InventoryItem,
  InventoryStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Promotion,
  PromotionType,
  PromotionStatus,
  CustomerSegment,
  CustomRequest,
  CustomRequestStatus,
  AdminSettings,
  UUID,
  ISODateString,
} from '@/types';
import { getCollection, saveCollection } from '@/services/collectionService';

// -----------------------------------------------------------------------------
// Generic Admin Hook Base
// -----------------------------------------------------------------------------

interface AdminCollectionOptions<T> {
  collectionName: string;
  defaultFilters: Record<string, unknown>;
  transform?: (item: T) => T;
  sortBy?: keyof T;
  sortDirection?: 'asc' | 'desc';
}

interface PaginationOptions {
  page: number;
  pageSize: number;
}

export interface AdminCollectionResult<T> {
  items: T[];
  filteredItems: T[];
  paginatedItems: T[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filters: Record<string, unknown>;
  setFilters: (filters: Partial<Record<string, unknown>>) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  create: (item: Omit<T, 'id' | 'createdAt' | 'updatedAt'>) => Promise<T>;
  update: (id: string, updates: Partial<T>) => Promise<void>;
  delete: (id: string) => Promise<void>;
}

// -----------------------------------------------------------------------------
// Inventory Hook
// -----------------------------------------------------------------------------

export interface InventoryFilters {
  search?: string;
  status?: InventoryStatus | '';
  category?: string;
  sortBy?: 'productName' | 'currentStock' | 'reorderLevel' | 'lastRestocked';
  sortDirection?: 'asc' | 'desc';
}

const DEFAULT_INVENTORY_FILTERS: InventoryFilters = {
  search: '',
  status: '',
  category: '',
  sortBy: 'productName',
  sortDirection: 'asc',
};

export function useAdminInventory() {
  const [filters, setFiltersState] = useState<InventoryFilters>(DEFAULT_INVENTORY_FILTERS);
  const [pagination, setPagination] = useState<PaginationOptions>({ page: 1, pageSize: 20 });
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchItems = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<InventoryItem>('inventory');
      setItems(data);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load inventory';
      setError(errorMessage);
      if (!silent) console.error('Error fetching inventory:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchItems(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchItems]);

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !filters.search ||
        item.inventoryId.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.productId.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.productName.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.categoryName.toLowerCase().includes(filters.search.toLowerCase());

      const matchesStatus = !filters.status || item.status === filters.status;
      const matchesCategory = !filters.category || item.categoryName === filters.category;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [items, filters.search, filters.status, filters.category]);

  // Sort items
  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];
    const direction = filters.sortDirection === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      const aVal = a[filters.sortBy as keyof InventoryItem];
      const bVal = b[filters.sortBy as keyof InventoryItem];
      if (aVal === undefined || bVal === undefined) return 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return direction * aVal.localeCompare(bVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return direction * (aVal - bVal);
      }
      return 0;
    });
    return sorted;
  }, [filteredItems, filters.sortBy, filters.sortDirection]);

  // Pagination
  const totalCount = sortedItems.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedItems.slice(start, start + pagination.pageSize);
  }, [sortedItems, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<InventoryFilters>) => {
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
    setFiltersState(DEFAULT_INVENTORY_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const hasActiveFilters = Boolean(filters.search || filters.status || filters.category);

  const createItem = useCallback(
    async (newItem: Omit<InventoryItem, 'inventoryId' | 'lastRestocked'>): Promise<InventoryItem> => {
      const item: InventoryItem = {
        ...newItem,
        inventoryId: `INV-${Date.now().toString(36).toUpperCase()}`,
        availableStock: newItem.currentStock - newItem.reservedStock,
        lastRestocked: new Date().toISOString(),
      };
      const updatedItems = [item, ...items];
      await saveCollection('inventory', updatedItems);
      setItems(updatedItems);
      return item;
    },
    [items]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<InventoryItem>) => {
      const updatedItems = items.map((item) =>
        item.inventoryId === id ? { ...item, ...updates } : item
      );
      await saveCollection('inventory', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  const updateItems = useCallback(
    async (updatesById: Record<string, Partial<InventoryItem>>) => {
      const updatedItems = items.map((item) => ({
        ...item,
        ...(updatesById[item.inventoryId] || {}),
      }));
      await saveCollection('inventory', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  const deleteItem = useCallback(
    async (ids: string | string[]) => {
      const deletedIds = new Set(Array.isArray(ids) ? ids : [ids]);
      const updatedItems = items.filter((item) => !deletedIds.has(item.inventoryId));
      await saveCollection('inventory', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  return {
    items,
    filteredItems: sortedItems,
    paginatedItems,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh: fetchItems,
    create: createItem,
    update: updateItem,
    updateMany: updateItems,
    delete: deleteItem,
  };
}

// -----------------------------------------------------------------------------
// Payments Hook
// -----------------------------------------------------------------------------

export interface PaymentFilters {
  search?: string;
  status?: PaymentStatus | '';
  method?: PaymentMethod | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'createdAt' | 'amount' | 'paidAt';
  sortDirection?: 'asc' | 'desc';
}

const DEFAULT_PAYMENT_FILTERS: PaymentFilters = {
  search: '',
  status: '',
  method: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
};

export function useAdminPayments() {
  const [filters, setFiltersState] = useState<PaymentFilters>(DEFAULT_PAYMENT_FILTERS);
  const [pagination, setPagination] = useState<PaginationOptions>({ page: 1, pageSize: 20 });
  const [items, setItems] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchItems = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<Payment>('payments');
      setItems(data);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load payments';
      setError(errorMessage);
      if (!silent) console.error('Error fetching payments:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchItems(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchItems]);

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !filters.search ||
        item.paymentId.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.orderNumber.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.customerName.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.transactionId?.toLowerCase().includes(filters.search.toLowerCase());

      const matchesStatus = !filters.status || item.status === filters.status;
      const matchesMethod = !filters.method || item.method === filters.method;
      const matchesDateFrom = !filters.dateFrom || item.createdAt >= filters.dateFrom;
      const matchesDateTo = !filters.dateTo || item.createdAt <= filters.dateTo + 'T23:59:59';

      return matchesSearch && matchesStatus && matchesMethod && matchesDateFrom && matchesDateTo;
    });
  }, [items, filters.search, filters.status, filters.method, filters.dateFrom, filters.dateTo]);

  // Sort items
  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];
    const direction = filters.sortDirection === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      const aVal = a[filters.sortBy as keyof Payment];
      const bVal = b[filters.sortBy as keyof Payment];
      if (aVal === undefined || bVal === undefined) return 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return direction * aVal.localeCompare(bVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return direction * (aVal - bVal);
      }
      return 0;
    });
    return sorted;
  }, [filteredItems, filters.sortBy, filters.sortDirection]);

  // Pagination
  const totalCount = sortedItems.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedItems.slice(start, start + pagination.pageSize);
  }, [sortedItems, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<PaymentFilters>) => {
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
    setFiltersState(DEFAULT_PAYMENT_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.method || filters.dateFrom || filters.dateTo
  );

  const createItem = useCallback(
    async (newItem: Omit<Payment, 'paymentId' | 'createdAt' | 'updatedAt'>): Promise<Payment> => {
      const item: Payment = {
        ...newItem,
        paymentId: `PAY-${Date.now().toString(36).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const updatedItems = [item, ...items];
      await saveCollection('payments', updatedItems);
      setItems(updatedItems);
      return item;
    },
    [items]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<Payment>) => {
      const updatedItems = items.map((item) =>
        item.paymentId === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
      );
      await saveCollection('payments', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const updatedItems = items.filter((item) => item.paymentId !== id);
      await saveCollection('payments', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  return {
    items,
    filteredItems: sortedItems,
    paginatedItems,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh: fetchItems,
    create: createItem,
    update: updateItem,
    delete: deleteItem,
  };
}

// -----------------------------------------------------------------------------
// Promotions Hook
// -----------------------------------------------------------------------------

export interface PromotionFilters {
  search?: string;
  status?: PromotionStatus | '';
  type?: PromotionType | '';
  segment?: CustomerSegment | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'createdAt' | 'startDate' | 'usageCount';
  sortDirection?: 'asc' | 'desc';
}

const DEFAULT_PROMOTION_FILTERS: PromotionFilters = {
  search: '',
  status: '',
  type: '',
  segment: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
};

export function useAdminPromotions() {
  const [filters, setFiltersState] = useState<PromotionFilters>(DEFAULT_PROMOTION_FILTERS);
  const [pagination, setPagination] = useState<PaginationOptions>({ page: 1, pageSize: 20 });
  const [items, setItems] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchItems = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<Promotion>('promotions');
      setItems(data);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load promotions';
      setError(errorMessage);
      if (!silent) console.error('Error fetching promotions:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchItems(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchItems]);

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !filters.search ||
        item.promotionId.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.code.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.description.toLowerCase().includes(filters.search.toLowerCase());

      const matchesStatus = !filters.status || item.status === filters.status;
      const matchesType = !filters.type || item.type === filters.type;
      const matchesSegment = !filters.segment || item.customerSegments?.includes(filters.segment);
      const matchesDateFrom = !filters.dateFrom || item.startDate >= filters.dateFrom;
      const matchesDateTo = !filters.dateTo || item.startDate <= filters.dateTo + 'T23:59:59';

      return matchesSearch && matchesStatus && matchesType && matchesSegment && matchesDateFrom && matchesDateTo;
    });
  }, [items, filters.search, filters.status, filters.type, filters.segment, filters.dateFrom, filters.dateTo]);

  // Sort items
  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];
    const direction = filters.sortDirection === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      const aVal = a[filters.sortBy as keyof Promotion];
      const bVal = b[filters.sortBy as keyof Promotion];
      if (aVal === undefined || bVal === undefined) return 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return direction * aVal.localeCompare(bVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return direction * (aVal - bVal);
      }
      return 0;
    });
    return sorted;
  }, [filteredItems, filters.sortBy, filters.sortDirection]);

  // Pagination
  const totalCount = sortedItems.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedItems.slice(start, start + pagination.pageSize);
  }, [sortedItems, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<PromotionFilters>) => {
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
    setFiltersState(DEFAULT_PROMOTION_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.type || filters.segment || filters.dateFrom || filters.dateTo
  );

  const createItem = useCallback(
    async (newItem: Omit<Promotion, 'promotionId' | 'createdAt' | 'updatedAt' | 'usageCount'>): Promise<Promotion> => {
      const item: Promotion = {
        ...newItem,
        promotionId: `PROMO-${Date.now().toString(36).toUpperCase()}`,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const updatedItems = [item, ...items];
      await saveCollection('promotions', updatedItems);
      setItems(updatedItems);
      return item;
    },
    [items]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<Promotion>) => {
      const updatedItems = items.map((item) =>
        item.promotionId === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
      );
      await saveCollection('promotions', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const updatedItems = items.filter((item) => item.promotionId !== id);
      await saveCollection('promotions', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  return {
    items,
    filteredItems: sortedItems,
    paginatedItems,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh: fetchItems,
    create: createItem,
    update: updateItem,
    delete: deleteItem,
  };
}

// -----------------------------------------------------------------------------
// Custom Requests Hook
// -----------------------------------------------------------------------------

export interface CustomRequestFilters {
  search?: string;
  status?: CustomRequestStatus | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'createdAt' | 'preferredDate';
  sortDirection?: 'asc' | 'desc';
}

const DEFAULT_CUSTOM_REQUEST_FILTERS: CustomRequestFilters = {
  search: '',
  status: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
};

export function useAdminCustomRequests() {
  const [filters, setFiltersState] = useState<CustomRequestFilters>(DEFAULT_CUSTOM_REQUEST_FILTERS);
  const [pagination, setPagination] = useState<PaginationOptions>({ page: 1, pageSize: 20 });
  const [items, setItems] = useState<CustomRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchItems = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<CustomRequest>('customRequests');
      setItems(data);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load custom requests';
      setError(errorMessage);
      if (!silent) console.error('Error fetching custom requests:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchItems(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchItems]);

  // Filter items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !filters.search ||
        item.requestId.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.customerName.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.customerEmail.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.occasion.toLowerCase().includes(filters.search.toLowerCase());

      const matchesStatus = !filters.status || item.status === filters.status;
      const matchesDateFrom = !filters.dateFrom || item.createdAt >= filters.dateFrom;
      const matchesDateTo = !filters.dateTo || item.createdAt <= filters.dateTo + 'T23:59:59';

      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo;
    });
  }, [items, filters.search, filters.status, filters.dateFrom, filters.dateTo]);

  // Sort items
  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];
    const direction = filters.sortDirection === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      const aVal = a[filters.sortBy as keyof CustomRequest];
      const bVal = b[filters.sortBy as keyof CustomRequest];
      if (aVal === undefined || bVal === undefined) return 0;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return direction * aVal.localeCompare(bVal);
      }
      return 0;
    });
    return sorted;
  }, [filteredItems, filters.sortBy, filters.sortDirection]);

  // Pagination
  const totalCount = sortedItems.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedItems.slice(start, start + pagination.pageSize);
  }, [sortedItems, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<CustomRequestFilters>) => {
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
    setFiltersState(DEFAULT_CUSTOM_REQUEST_FILTERS);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.dateFrom || filters.dateTo
  );

  const createItem = useCallback(
    async (newItem: Omit<CustomRequest, 'requestId' | 'createdAt' | 'updatedAt'>): Promise<CustomRequest> => {
      const item: CustomRequest = {
        ...newItem,
        requestId: `CR-${Date.now().toString(36).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const updatedItems = [item, ...items];
      await saveCollection('customRequests', updatedItems);
      setItems(updatedItems);
      return item;
    },
    [items]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<CustomRequest>) => {
      const updatedItems = items.map((item) =>
        item.requestId === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
      );
      await saveCollection('customRequests', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const updatedItems = items.filter((item) => item.requestId !== id);
      await saveCollection('customRequests', updatedItems);
      setItems(updatedItems);
    },
    [items]
  );

  return {
    items,
    filteredItems: sortedItems,
    paginatedItems,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh: fetchItems,
    create: createItem,
    update: updateItem,
    delete: deleteItem,
  };
}

// -----------------------------------------------------------------------------
// Settings Hook
// -----------------------------------------------------------------------------

export function useAdminSettings() {
  const [items, setItems] = useState<AdminSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  const fetchItems = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await getCollection<AdminSettings>('settings');
      // Settings collection returns an array, get the first item or create default
      const settings = data[0] || {
        storeName: 'CorecesCake Bakery',
        supportEmail: 'support@corecescake.com',
        phone: '+63 917 000 0000',
        address: '123 Baker Street, Manila',
        theme: 'light' as const,
        compactSidebar: false,
        emailNotifications: true,
        orderAlerts: true,
        lowStockAlerts: true,
        promotionAlerts: true,
        twoFactorEnabled: false,
        sessionTimeout: 30,
        settingId: 'settings-main',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setItems(settings);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load settings';
      setError(errorMessage);
      if (!silent) console.error('Error fetching settings:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const updateSettings = useCallback(
    async (updates: Partial<AdminSettings>) => {
      if (!items) return;
      const updated = { ...items, ...updates, updatedAt: new Date().toISOString() };
      await saveCollection('settings', [updated]);
      setItems(updated);
    },
    [items]
  );

  return {
    settings: items,
    isLoading,
    error,
    refresh: fetchItems,
    update: updateSettings,
  };
}