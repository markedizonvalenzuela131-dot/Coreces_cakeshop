// ============================================================================
// CorecesCake Bakery - API Client
// ============================================================================

import { ENV } from '@/constants/config';
import type { ApiResponse, PaginatedResponse, PaginationParams, FilterParams } from '@/types';

// -----------------------------------------------------------------------------
// Type Definitions
// -----------------------------------------------------------------------------

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined> | PaginationParams & FilterParams;
  skipAuth?: boolean;
}

export interface ApiError extends Error {
  status?: number;
  code?: string;
  details?: Record<string, unknown>;
}

// -----------------------------------------------------------------------------
// Token Management
// -----------------------------------------------------------------------------

let authToken: string | null = null;
let refreshToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token) {
    localStorage.setItem(ENV.STORAGE_KEYS.AUTH_TOKEN, token);
  } else {
    localStorage.removeItem(ENV.STORAGE_KEYS.AUTH_TOKEN);
  }
}

export function getAuthToken(): string | null {
  if (!authToken) {
    authToken = localStorage.getItem(ENV.STORAGE_KEYS.AUTH_TOKEN);
  }
  return authToken;
}

export function setRefreshToken(token: string | null): void {
  refreshToken = token;
  if (token) {
    localStorage.setItem(ENV.STORAGE_KEYS.REFRESH_TOKEN, token);
  } else {
    localStorage.removeItem(ENV.STORAGE_KEYS.REFRESH_TOKEN);
  }
}

export function getRefreshToken(): string | null {
  if (!refreshToken) {
    refreshToken = localStorage.getItem(ENV.STORAGE_KEYS.REFRESH_TOKEN);
  }
  return refreshToken;
}

export function clearTokens(): void {
  authToken = null;
  refreshToken = null;
  localStorage.removeItem(ENV.STORAGE_KEYS.AUTH_TOKEN);
  localStorage.removeItem(ENV.STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(ENV.STORAGE_KEYS.USER_DATA);
}

// -----------------------------------------------------------------------------
// URL Building
// -----------------------------------------------------------------------------

function buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined> | PaginationParams & FilterParams): string {
  const url = new URL(`${ENV.API_BASE_URL}${endpoint}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.append(key, String(value));
      }
    });
  }

  return url.toString();
}

// -----------------------------------------------------------------------------
// Request/Response Interceptors
// -----------------------------------------------------------------------------

type RequestInterceptor = (options: RequestOptions) => RequestOptions | Promise<RequestOptions>;
type ResponseInterceptor = (response: Response) => Response | ApiResponse<unknown> | Promise<Response | ApiResponse<unknown>>;
type ErrorInterceptor = (error: ApiError) => ApiError | Promise<ApiError>;

const requestInterceptors: RequestInterceptor[] = [];
const responseInterceptors: ResponseInterceptor[] = [];
const errorInterceptors: ErrorInterceptor[] = [];

export function addRequestInterceptor(interceptor: RequestInterceptor): void {
  requestInterceptors.push(interceptor);
}

export function addResponseInterceptor(interceptor: ResponseInterceptor): void {
  responseInterceptors.push(interceptor);
}

export function addErrorInterceptor(interceptor: ErrorInterceptor): void {
  errorInterceptors.push(interceptor);
}

async function runRequestInterceptors(options: RequestOptions): Promise<RequestOptions> {
  let modifiedOptions = options;
  for (const interceptor of requestInterceptors) {
    modifiedOptions = await interceptor(modifiedOptions);
  }
  return modifiedOptions;
}

async function runResponseInterceptors(response: Response): Promise<Response | ApiResponse<unknown>> {
  let modifiedResponse: Response | ApiResponse<unknown> = response;
  for (const interceptor of responseInterceptors) {
    if (!(modifiedResponse instanceof Response)) break;
    modifiedResponse = await interceptor(modifiedResponse);
  }
  return modifiedResponse;
}

async function runErrorInterceptors(error: ApiError): Promise<ApiError> {
  let modifiedError = error;
  for (const interceptor of errorInterceptors) {
    modifiedError = await interceptor(modifiedError);
  }
  return modifiedError;
}

// -----------------------------------------------------------------------------
// Default Interceptors
// -----------------------------------------------------------------------------

// Add auth header to requests
addRequestInterceptor(async (options) => {
  if (!options.skipAuth) {
    const token = getAuthToken();
    if (token) {
      options.headers = {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      };
    }
  }
  return options;
});

// Handle token refresh on 401
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAuthToken(): Promise<string | null> {
  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) return null;

  if (isRefreshing) {
    return refreshPromise!;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const response = await fetch(`${ENV.API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken }),
      });

      if (!response.ok) throw new Error('Token refresh failed');

      const data = await response.json();
      if (data.success && data.data?.accessToken) {
        setAuthToken(data.data.accessToken);
        if (data.data.refreshToken) {
          setRefreshToken(data.data.refreshToken);
        }
        return data.data.accessToken;
      }
      throw new Error('Invalid refresh response');
    } catch {
      clearTokens();
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Handle 401 responses
addResponseInterceptor(async (response) => {
  if (response.status === 401 && !response.url.includes('/auth/refresh')) {
    const newToken = await refreshAuthToken();
    if (newToken) {
      // Retry the original request with new token
      const retryResponse = await fetch(response.url, {
        ...response,
        headers: {
          ...response.headers,
          Authorization: `Bearer ${newToken}`,
        },
      });
      // Dispatch event to notify auth context to re-fetch user data (role may have changed)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('corecescake:auth-updated'));
      }
      return retryResponse;
    }
  }
  return response;
});

// Parse JSON responses
addResponseInterceptor(async (response) => {
  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    const data = await response.json();
    if (!response.ok) {
      const error: ApiError = new Error(data.message || 'API Error');
      error.status = response.status;
      error.code = data.code;
      error.details = data.details;
      throw error;
    }
    return data as ApiResponse<unknown>;
  }
  return response;
});

// -----------------------------------------------------------------------------
// Core API Functions
// -----------------------------------------------------------------------------

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { params, skipAuth, ...fetchOptions } = options;

  // Apply request interceptors
  const modifiedOptions = await runRequestInterceptors({
    ...fetchOptions,
    skipAuth,
    headers: {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    },
  });

  const url = buildUrl(endpoint, params);

  try {
    const response = await fetch(url, modifiedOptions);

    // Apply response interceptors
    const processedResponse = await runResponseInterceptors(response);

    if (processedResponse instanceof Response) {
      // If not JSON, return as-is
      const text = await processedResponse.text();
      return { success: processedResponse.ok, data: text as unknown as T };
    }

    return processedResponse as ApiResponse<T>;
  } catch (error) {
    // Apply error interceptors
    const apiError = error as ApiError;
    const processedError = await runErrorInterceptors(apiError);
    throw processedError;
  }
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),

  put: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),

  patch: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),

  // Paginated GET
  getPaginated: <T>(endpoint: string, params?: PaginationParams & FilterParams, options?: RequestOptions) =>
    request<PaginatedResponse<T>>(endpoint, { ...options, method: 'GET', params }),

  // File upload
  upload: <T>(endpoint: string, file: File, options?: RequestOptions) => {
    const formData = new FormData();
    formData.append('file', file);

    return request<T>(endpoint, {
      ...options,
      method: 'POST',
      headers: {}, // Let browser set Content-Type with boundary
      body: formData,
    });
  },

  // Multiple file upload
  uploadMultiple: <T>(endpoint: string, files: File[], options?: RequestOptions) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    return request<T>(endpoint, {
      ...options,
      method: 'POST',
      headers: {},
      body: formData,
    });
  },
};

// -----------------------------------------------------------------------------
// API Endpoints
// -----------------------------------------------------------------------------

export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
  },

  // Customers
  CUSTOMERS: {
    LIST: '/customers',
    DETAIL: (id: string) => `/customers/${id}`,
    PROFILE: '/customers/profile',
    ORDERS: '/customers/orders',
    ADDRESSES: '/customers/addresses',
    ADDRESS: (id: string) => `/customers/addresses/${id}`,
  },

  // Products
  PRODUCTS: {
    LIST: '/products',
    DETAIL: (id: string) => `/products/${id}`,
    SEARCH: '/products/search',
    CATEGORIES: '/products/categories',
    CATEGORY: (id: string) => `/products/categories/${id}`,
  },

  // Cart
  CART: {
    GET: '/cart',
    ADD: '/cart/items',
    UPDATE: (id: string) => `/cart/items/${id}`,
    REMOVE: (id: string) => `/cart/items/${id}`,
    CLEAR: '/cart/clear',
  },

  // Orders
  ORDERS: {
    LIST: '/orders',
    DETAIL: (id: string) => `/orders/${id}`,
    CREATE: '/orders',
    UPDATE_STATUS: (id: string) => `/orders/${id}/status`,
    CANCEL: (id: string) => `/orders/${id}/cancel`,
  },

  // Pickup
  PICKUP: {
    SCHEDULES: '/pickup-schedules',
    SCHEDULE: (id: string) => `/pickup-schedules/${id}`,
    AVAILABILITY: '/pickup-schedules/availability',
  },

  // Admin
  ADMIN: {
    STATS: '/admin/stats',
    ANALYTICS: '/admin/analytics',
    USERS: '/admin/users',
    USER: (id: string) => `/admin/users/${id}`,
  },

  // Payments
  PAYMENTS: {
    LIST: '/payments',
    DETAIL: (id: string) => `/payments/${id}`,
    PROCESS: '/payments/process',
    REFUND: (id: string) => `/payments/${id}/refund`,
  },

  // Promotions
  PROMOTIONS: {
    LIST: '/promotions',
    DETAIL: (id: string) => `/promotions/${id}`,
    VALIDATE: '/promotions/validate',
  },

  // Inventory
  INVENTORY: {
    LIST: '/inventory',
    DETAIL: (id: string) => `/inventory/${id}`,
    ADJUST: '/inventory/adjust',
    LOW_STOCK: '/inventory/low-stock',
  },
} as const;

// -----------------------------------------------------------------------------
// Initialization
// -----------------------------------------------------------------------------

export function initializeApi(): void {
  // Load tokens from localStorage on app start
  const token = localStorage.getItem(ENV.STORAGE_KEYS.AUTH_TOKEN);
  const refresh = localStorage.getItem(ENV.STORAGE_KEYS.REFRESH_TOKEN);
  if (token) authToken = token;
  if (refresh) refreshToken = refresh;
}

// Initialize on module load
if (typeof window !== 'undefined') {
  initializeApi();
}

export default api;