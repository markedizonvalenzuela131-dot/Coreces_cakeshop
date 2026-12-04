// ============================================================================
// SweetCrumb Bakery - useOrders Hook
// Uses orderService for data access (mock now, API ready)
// ============================================================================

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { OrderStatusName } from '@/types';
import type { OrderRecord } from '@/data/mockData.types';
import type { StoredOrder } from '@/utils/orderStore';
import {
  deleteStoredOrder,
  getStoredOrders,
  updateStoredOrderStatus,
} from '@/utils/orderStore';
import { getCollection } from '@/services/collectionService';

export interface OrderFilters {
  search?: string;
  status?: OrderStatusName | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';
}

interface OrderPaginationOptions {
  page: number;
  pageSize: number;
}

export interface UseOrdersResult {
  orders: OrderRecord[];
  filteredOrders: OrderRecord[];
  paginatedOrders: OrderRecord[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filters: OrderFilters;
  setFilters: (filters: Partial<OrderFilters>) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  getOrderById: (id: string) => OrderRecord | undefined;
  getOrderByIdAsync: (id: string) => Promise<OrderRecord | undefined>;
  clearFilters: () => void;
  refresh: () => Promise<void>;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_FILTERS: OrderFilters = {
  search: '',
  status: '',
  dateFrom: '',
  dateTo: '',
  sortBy: 'date-desc',
};

const DEFAULT_PAGE_SIZE = 10;

type StoredOrderPayload = Omit<StoredOrder, 'customer' | 'items'> & {
  customer?: Partial<StoredOrder['customer']>;
  customerEmail?: string;
  customerPhone?: string;
  items?: StoredOrder['items'];
};

function toOrderRecord(order: StoredOrderPayload): OrderRecord {
  return {
    orderId: order.orderId,
    customerId: order.customerId || '',
    customerName: order.customerName || 'Customer',
    customerEmail: order.customer?.email || order.customerEmail || '',
    customerPhone: order.customer?.contactNumber || order.customerPhone || '',
    orderDate: order.orderDate,
    totalAmount: Number(order.totalAmount) || 0,
    statusName: order.statusName,
    pickupDate: order.pickupDate || '',
    pickupTime: order.pickupTime || '',
    itemCount: order.itemCount ?? order.items?.reduce((count, item) => count + item.quantity, 0) ?? 0,
    remarks: order.remarks || '',
    discountAmount: order.discountAmount,
    promoCode: order.promoCode,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory || [],
    items: (order.items || []).map((item) => ({
      productName: item.productName || 'Cake',
      quantity: Number(item.quantity) || 0,
      unitPriceAtOrder: Number(item.unitPriceAtOrder) || 0,
      lineTotal: Number(item.lineTotal) || 0,
      imageReference: item.imageReference,
    })),
  };
}

function getOrdersFetchErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = Number((error as { status?: unknown }).status);
    if (status === 401) return 'Your session expired. Sign in again to load orders.';
    if (status === 403) return 'This account is not authorized to view admin orders.';
    if (status >= 500) return `The API server returned an error (${status}). Check the server and database logs.`;
  }

  if (error instanceof TypeError) {
    return 'Could not reach the API server. Start the server and confirm VITE_API_BASE_URL points to it.';
  }

  return error instanceof Error && error.message
    ? `Failed to load orders: ${error.message}`
    : 'Failed to load orders. Check the API server and your sign-in session.';
}

export function useOrders(customerId?: string): UseOrdersResult {
  const [filters, setFiltersState] = useState<OrderFilters>(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState<OrderPaginationOptions>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFetchingRef = useRef(false);

  // Fetch orders from service
  const fetchOrders = useCallback(async (silent = false) => {
    // Prevent overlapping requests, especially when a poll takes longer than 10 seconds.
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const remoteOrders = await getCollection<StoredOrderPayload>('orders');
      const orderMap = new Map<string, OrderRecord>();
      getStoredOrders().forEach(order => orderMap.set(order.orderId, toOrderRecord(order)));
      remoteOrders.forEach(order => orderMap.set(order.orderId, toOrderRecord(order)));

      const customerOrders = Array.from(orderMap.values()).filter(order =>
        customerId === undefined || order.customerId === customerId
      );

      // Sort by date descending
      customerOrders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());

      setOrders(customerOrders);
      setError(null);
    } catch (err) {
      setError(getOrdersFetchErrorMessage(err));
      if (!silent) console.error('Error fetching orders:', err);
    } finally {
      if (!silent) setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [customerId]);

  // Load initially, then refresh admin order records every 10 seconds.
  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (customerId !== undefined) return;

    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchOrders(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [customerId, fetchOrders]);

  // Apply search filter (client-side)
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        !filters.search ||
        order.orderId.toLowerCase().includes(filters.search.toLowerCase()) ||
        order.customerName.toLowerCase().includes(filters.search.toLowerCase()) ||
        order.customerEmail.toLowerCase().includes(filters.search.toLowerCase()) ||
        order.customerPhone.toLowerCase().includes(filters.search.toLowerCase()) ||
        order.items.some((item: { productName: string }) =>
          item.productName.toLowerCase().includes(filters.search!.toLowerCase())
        );
      const orderDate = order.orderDate.slice(0, 10);
      const matchesStatus = !filters.status || order.statusName === filters.status;
      const matchesDateFrom = !filters.dateFrom || orderDate >= filters.dateFrom;
      const matchesDateTo = !filters.dateTo || orderDate <= filters.dateTo;

      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo;
    });
  }, [orders, filters.search, filters.status, filters.dateFrom, filters.dateTo]);

  // Apply sorting
  const sortedOrders = useMemo(() => {
    const sorted = [...filteredOrders];
    switch (filters.sortBy) {
      case 'date-asc':
        sorted.sort((a, b) => new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime());
        break;
      case 'amount-desc':
        sorted.sort((a, b) => b.totalAmount - a.totalAmount);
        break;
      case 'amount-asc':
        sorted.sort((a, b) => a.totalAmount - b.totalAmount);
        break;
      default:
        sorted.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
    }
    return sorted;
  }, [filteredOrders, filters.sortBy]);

  // Pagination
  const totalCount = sortedOrders.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedOrders.slice(start, start + pagination.pageSize);
  }, [sortedOrders, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<OrderFilters>) => {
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
    filters.search || filters.status || filters.dateFrom || filters.dateTo
  );

  // Synchronous version (read from loaded state)
  const getOrderById = useCallback((id: string) => {
    return orders.find(o => o.orderId === id);
  }, [orders]);

  // Async version (fetch from service)
  const getOrderByIdAsync = useCallback(async (id: string) => {
    const loaded = orders.find(item => item.orderId === id);
    if (loaded) return loaded;
    try {
      const remoteOrders = await getCollection<StoredOrderPayload>('orders');
      const remote = remoteOrders.find(order => order.orderId === id);
      return remote ? toOrderRecord(remote) : undefined;
    } catch (error) {
      console.error(`Could not load order "${id}":`, error);
      return undefined;
    }
  }, [orders]);

  return {
    orders,
    filteredOrders: sortedOrders,
    paginatedOrders,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    getOrderById,
    getOrderByIdAsync,
    clearFilters,
    refresh: fetchOrders,
    hasActiveFilters,
    isLoading,
    error,
  };
}

// Admin-specific hook with additional features
export function useAdminOrders(): UseOrdersResult & {
  updateOrderStatus: (orderId: string, status: OrderStatusName, reason?: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
} {
  const base = useOrders();
  const [isMutating, setIsMutating] = useState(false);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatusName, reason?: string) => {
    setIsMutating(true);
    try {
      const current = base.orders.find(order => order.orderId === orderId);
      if (!current) throw new Error(`Order "${orderId}" was not found`);
      if (status === current.statusName) return;
      await updateStoredOrderStatus(orderId, status, current.statusName, reason);
      await base.refresh();
    } finally {
      setIsMutating(false);
    }
  }, [base.orders, base.refresh]);

  const deleteOrder = useCallback(async (orderId: string) => {
    setIsMutating(true);
    try {
      if (!base.orders.some(order => order.orderId === orderId)) {
        throw new Error(`Order "${orderId}" was not found`);
      }
      await deleteStoredOrder(orderId);
      await base.refresh();
    } finally {
      setIsMutating(false);
    }
  }, [base.orders, base.refresh]);

  return {
    ...base,
    updateOrderStatus,
    deleteOrder,
    isLoading: base.isLoading || isMutating,
  };
}