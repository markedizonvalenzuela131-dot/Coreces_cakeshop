// ============================================================================
// CorecesCake - useCustomers Hook
// Uses customerService for data access (real API)
// ============================================================================

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { Customer, CustomerProfile, PaginatedResponse, PaginationParams, FilterParams } from '@/types';
import { customerService } from '@/services/customerService';
import { getCollection } from '@/services/collectionService';

// Extended FilterParams with accountStatus for admin queries
interface AdminFilterParams extends FilterParams {
  accountStatus?: Customer['accountStatus'];
}

export interface CustomerFilters {
  search?: string;
  status?: 'Active' | 'Inactive' | 'Suspended' | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'name-asc' | 'name-desc' | 'date-asc' | 'date-desc' | 'orders-desc' | 'spent-desc';
}

interface CustomerPaginationOptions {
  page: number;
  pageSize: number;
}

export interface UseCustomersResult {
  customers: CustomerProfile[];
  filteredCustomers: CustomerProfile[];
  paginatedCustomers: CustomerProfile[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filters: CustomerFilters;
  setFilters: (filters: Partial<CustomerFilters>) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  getCustomerById: (id: string) => CustomerProfile | undefined;
  getCustomerByIdAsync: (id: string) => Promise<CustomerProfile | undefined>;
  getCustomersByStatus: (status: Customer['accountStatus']) => CustomerProfile[];
  getCustomersByStatusAsync: (status: Customer['accountStatus']) => Promise<CustomerProfile[]>;
  searchCustomers: (query: string) => CustomerProfile[];
  searchCustomersAsync: (query: string) => Promise<CustomerProfile[]>;
  clearFilters: () => void;
  hasActiveFilters: boolean;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  // Admin actions
  createCustomer?: (data: Pick<CustomerProfile, 'firstName' | 'lastName' | 'email' | 'contactNumber' | 'address' | 'accountStatus'>) => Promise<{ customer: CustomerProfile; temporaryPassword: string }>;
  updateCustomer?: (id: string, updates: Partial<Customer>) => Promise<void>;
  deleteCustomer?: (id: string) => Promise<void>;
  toggleStatus?: (id: string) => Promise<void>;
}

const DEFAULT_FILTERS: CustomerFilters = {
  search: '',
  status: '',
  dateFrom: undefined,
  dateTo: undefined,
  sortBy: 'date-desc',
};

const DEFAULT_PAGE_SIZE = 10;

export function useCustomers(): UseCustomersResult {
  const [filters, setFiltersState] = useState<CustomerFilters>(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState<CustomerPaginationOptions>({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch customers from service
  const fetchCustomers = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const params: PaginationParams & AdminFilterParams = {
        page: 1,
        pageSize: 100, // Get all for client-side filtering
        search: filters.search || undefined,
        accountStatus: filters.status || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
      };
      const response = await customerService.getAllCustomers(params);
      setCustomers(response.items);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load customers';
      setError(errorMessage);
      if (!silent) console.error('Error fetching customers:', err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [filters.search, filters.status, filters.dateFrom, filters.dateTo]);

  // Auto-refresh every 10 seconds for admin
  useEffect(() => {
    const refreshQuietly = () => {
      if (document.visibilityState === 'visible') void fetchCustomers(true);
    };
    const interval = window.setInterval(refreshQuietly, 10_000);
    window.addEventListener('focus', refreshQuietly);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshQuietly);
    };
  }, [fetchCustomers]);

  // Load data on mount and when filters change
  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Apply filters (client-side for now)
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const matchesSearch =
        !filters.search ||
        customer.firstName.toLowerCase().includes(filters.search.toLowerCase()) ||
        customer.lastName.toLowerCase().includes(filters.search.toLowerCase()) ||
        customer.email.toLowerCase().includes(filters.search.toLowerCase()) ||
        customer.username.toLowerCase().includes(filters.search.toLowerCase()) ||
        customer.contactNumber.includes(filters.search);

      const matchesStatus = !filters.status || customer.accountStatus === filters.status;

      const registrationDate = customer.registrationDate.slice(0, 10);
      const matchesDateFrom = !filters.dateFrom || registrationDate >= filters.dateFrom;
      const matchesDateTo = !filters.dateTo || registrationDate <= filters.dateTo;

      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo;
    });
  }, [customers, filters]);

  // Apply sorting
  const sortedCustomers = useMemo(() => {
    const sorted = [...filteredCustomers];
    switch (filters.sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`));
        break;
      case 'name-desc':
        sorted.sort((a, b) => `${b.firstName} ${b.lastName}`.localeCompare(`${a.firstName} ${a.lastName}`));
        break;
      case 'date-asc':
        sorted.sort((a, b) => new Date(a.registrationDate).getTime() - new Date(b.registrationDate).getTime());
        break;
      case 'date-desc':
        sorted.sort((a, b) => new Date(b.registrationDate).getTime() - new Date(a.registrationDate).getTime());
        break;
      case 'orders-desc':
      case 'spent-desc':
        // In a real app, this would sort by order count or total spent
        break;
    }
    return sorted;
  }, [filteredCustomers, filters.sortBy]);

  // Pagination
  const totalCount = sortedCustomers.length;
  const totalPages = Math.ceil(totalCount / pagination.pageSize);
  const currentPage = Math.min(Math.max(pagination.page, 1), totalPages || 1);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pagination.pageSize;
    return sortedCustomers.slice(start, start + pagination.pageSize);
  }, [sortedCustomers, currentPage, pagination.pageSize]);

  const setFilters = useCallback((newFilters: Partial<CustomerFilters>) => {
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
    filters.status ||
    filters.dateFrom ||
    filters.dateTo
  );

  // Synchronous versions (read from loaded state)
  const getCustomerById = useCallback((id: string) => {
    return customers.find(c => c.customerId === id);
  }, [customers]);

  const getCustomersByStatus = useCallback((status: Customer['accountStatus']) => {
    return customers.filter(c => c.accountStatus === status);
  }, [customers]);

  const searchCustomers = useCallback((query: string) => {
    const lowerQuery = query.toLowerCase();
    return customers.filter(c =>
      c.firstName.toLowerCase().includes(lowerQuery) ||
      c.lastName.toLowerCase().includes(lowerQuery) ||
      c.email.toLowerCase().includes(lowerQuery) ||
      c.username.toLowerCase().includes(lowerQuery) ||
      c.contactNumber.includes(query)
    );
  }, [customers]);

  // Async versions (fetch from service)
  const getCustomerByIdAsync = useCallback(async (id: string) => {
    try {
      const customer = await customerService.getCustomerById(id);
      return customer;
    } catch {
      return undefined;
    }
  }, []);

  const getCustomersByStatusAsync = useCallback(async (status: Customer['accountStatus']) => {
    try {
      const response = await customerService.getAllCustomers({ accountStatus: status, page: 1, pageSize: 100 } as PaginationParams & AdminFilterParams);
      return response.items;
    } catch {
      return [];
    }
  }, []);

  const searchCustomersAsync = useCallback(async (query: string) => {
    try {
      const response = await customerService.getAllCustomers({ search: query, page: 1, pageSize: 100 });
      return response.items;
    } catch {
      return [];
    }
  }, []);

  return {
    customers,
    filteredCustomers: sortedCustomers,
    paginatedCustomers,
    totalCount,
    totalPages,
    currentPage,
    pageSize: pagination.pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    getCustomerById,
    getCustomerByIdAsync,
    getCustomersByStatus,
    getCustomersByStatusAsync,
    searchCustomers,
    searchCustomersAsync,
    clearFilters,
    hasActiveFilters,
    isLoading,
    error,
    refresh: fetchCustomers,
  };
}

// Admin-specific hook with CRUD operations
export function useAdminCustomers(): UseCustomersResult & {
  createCustomer: (data: Pick<CustomerProfile, 'firstName' | 'lastName' | 'email' | 'contactNumber' | 'address' | 'accountStatus'>) => Promise<{ customer: CustomerProfile; temporaryPassword: string }>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  toggleStatus: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
} {
  const base = useCustomers();
  const [isMutating, setIsMutating] = useState(false);

  const createCustomer = useCallback(
    async (customerData: Pick<CustomerProfile, 'firstName' | 'lastName' | 'email' | 'contactNumber' | 'address' | 'accountStatus'>): Promise<{ customer: CustomerProfile; temporaryPassword: string }> => {
      setIsMutating(true);
      try {
        const result = await customerService.createCustomer({
          firstName: customerData.firstName,
          lastName: customerData.lastName,
          email: customerData.email,
          contactNumber: customerData.contactNumber,
          address: customerData.address,
          accountStatus: customerData.accountStatus,
        });
        await base.refresh();
        return result;
      } finally {
        setIsMutating(false);
      }
    },
    [base]
  );

  const updateCustomer = useCallback(
    async (id: string, updates: Partial<Customer>) => {
      setIsMutating(true);
      try {
        await customerService.updateCustomer(id, updates);
        await base.refresh();
      } finally {
        setIsMutating(false);
      }
    },
    [base]
  );

  const deleteCustomer = useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        await customerService.deleteCustomer(id);
        await base.refresh();
      } finally {
        setIsMutating(false);
      }
    },
    [base]
  );

  const toggleStatus = useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        const customer = base.customers.find(c => c.customerId === id);
        if (!customer) throw new Error('Customer not found');
        const statuses: Customer['accountStatus'][] = ['Active', 'Inactive', 'Suspended'];
        const currentIndex = statuses.indexOf(customer.accountStatus);
        const nextIndex = (currentIndex + 1) % statuses.length;
        await customerService.updateCustomerStatus(id, statuses[nextIndex]);
        await base.refresh();
      } finally {
        setIsMutating(false);
      }
    },
    [base]
  );

  return {
    ...base,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    toggleStatus,
    refresh: base.refresh,
    isLoading: base.isLoading || isMutating,
  };
}

// Hook for single customer management
export function useCustomer(customerId?: string) {
  const { getCustomerByIdAsync } = useCustomers();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomer = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const found = await getCustomerByIdAsync(id);
      if (found) {
        setCustomer(found);
      } else {
        setError('Customer not found');
      }
    } catch (err) {
      setError('Failed to fetch customer');
    } finally {
      setIsLoading(false);
    }
  }, [getCustomerByIdAsync]);

  return {
    customer,
    isLoading,
    error,
    fetchCustomer,
    clearError: () => setError(null),
  };
}

// Hook for customer statistics
export function useCustomerStats() {
  const { customers } = useCustomers();

  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter(c => c.accountStatus === 'Active').length;
    const inactive = customers.filter(c => c.accountStatus === 'Inactive').length;
    const suspended = customers.filter(c => c.accountStatus === 'Suspended').length;
    const thisMonth = customers.filter(c => {
      const regDate = new Date(c.registrationDate);
      const now = new Date();
      return regDate.getMonth() === now.getMonth() && regDate.getFullYear() === now.getFullYear();
    }).length;

    return { total, active, inactive, suspended, thisMonth };
  }, [customers]);

  return stats;
}