// ============================================================================
// CorecesCake Bakery - Route Definitions
// ============================================================================

// -----------------------------------------------------------------------------
// Public Routes
// -----------------------------------------------------------------------------

export const PUBLIC_ROUTES = {
  HOME: '/',
  CATALOG: '/catalog',
  PRODUCT: (id: string) => `/product/${id}`,
  CART: '/cart',
  CHECKOUT: '/checkout',
  ORDER_SUCCESS: (id: string) => `/order-success/${id}`,
} as const;

// -----------------------------------------------------------------------------
// Auth Routes
// -----------------------------------------------------------------------------

export const AUTH_ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
} as const;

// -----------------------------------------------------------------------------
// Customer Protected Routes
// -----------------------------------------------------------------------------

export const CUSTOMER_ROUTES = {
  ORDERS: '/orders',
  ORDER_DETAIL: (id: string) => `/orders/${id}`,
  PROFILE: '/profile',
  SETTINGS: '/settings',
  FAVORITES: '/favorites',
  CUSTOM_CAKE: '/custom-cake',
} as const;

// -----------------------------------------------------------------------------
// Admin Routes
// -----------------------------------------------------------------------------

export const ADMIN_ROUTES = {
  ROOT: '/admin',
  DASHBOARD: '/admin/dashboard',
  PRODUCTS: '/admin/products',
  PRODUCT_NEW: '/admin/products/new',
  PRODUCT_EDIT: (id: string) => `/admin/products/${id}/edit`,
  ORDERS: '/admin/orders',
  ORDER_DETAIL: (id: string) => `/admin/orders/${id}`,
  CATEGORIES: '/admin/categories',
  PICKUP: '/admin/pickup',
  ANALYTICS: '/admin/analytics',
  SETTINGS: '/admin/settings',
  CUSTOMERS: '/admin/customers',
  INVENTORY: '/admin/inventory',
  PAYMENTS: '/admin/payments',
  PROMOTIONS: '/admin/promotions',
  CUSTOM_REQUESTS: '/admin/custom-requests',
} as const;

// -----------------------------------------------------------------------------
// All Routes Combined (for easy access)
// -----------------------------------------------------------------------------

export const ROUTES = {
  ...PUBLIC_ROUTES,
  ...AUTH_ROUTES,
  ...CUSTOMER_ROUTES,
  ...ADMIN_ROUTES,
} as const;

// -----------------------------------------------------------------------------
// Route Helpers
// -----------------------------------------------------------------------------

export function isPublicRoute(path: string): boolean {
  return Object.values(PUBLIC_ROUTES).some(route =>
    typeof route === 'string' ? route === path : route(path).startsWith(path)
  );
}

export function isAuthRoute(path: string): boolean {
  return Object.values(AUTH_ROUTES).some(route => route === path);
}

export function isCustomerRoute(path: string): boolean {
  return Object.values(CUSTOMER_ROUTES).some(route =>
    typeof route === 'string' ? route === path : route(path).startsWith(path)
  );
}

export function isAdminRoute(path: string): boolean {
  return Object.values(ADMIN_ROUTES).some(route =>
    typeof route === 'string' ? route === path : route(path).startsWith(path)
  );
}

export function requiresAuth(path: string): boolean {
  return isCustomerRoute(path) || isAdminRoute(path);
}

export function requiresAdmin(path: string): boolean {
  return isAdminRoute(path);
}

// -----------------------------------------------------------------------------
// Navigation Menu Items
// -----------------------------------------------------------------------------

export const PUBLIC_NAV_ITEMS = [
  { label: 'Home', href: PUBLIC_ROUTES.HOME },
  { label: 'Catalog', href: PUBLIC_ROUTES.CATALOG },
] as const;

export const CUSTOMER_NAV_ITEMS = [
  { label: 'My Orders', href: CUSTOMER_ROUTES.ORDERS },
  { label: 'Favorites', href: CUSTOMER_ROUTES.FAVORITES },
  { label: 'Custom Cake', href: CUSTOMER_ROUTES.CUSTOM_CAKE },
  { label: 'Profile', href: CUSTOMER_ROUTES.PROFILE },
] as const;

export const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard', href: ADMIN_ROUTES.DASHBOARD },
  { label: 'Products', href: ADMIN_ROUTES.PRODUCTS },
  { label: 'Orders', href: ADMIN_ROUTES.ORDERS },
  { label: 'Categories', href: ADMIN_ROUTES.CATEGORIES },
  { label: 'Customers', href: ADMIN_ROUTES.CUSTOMERS },
  { label: 'Pickup', href: ADMIN_ROUTES.PICKUP },
  { label: 'Inventory', href: ADMIN_ROUTES.INVENTORY },
  { label: 'Payments', href: ADMIN_ROUTES.PAYMENTS },
  { label: 'Promotions', href: ADMIN_ROUTES.PROMOTIONS },
  { label: 'Analytics', href: ADMIN_ROUTES.ANALYTICS },
  { label: 'Custom Requests', href: ADMIN_ROUTES.CUSTOM_REQUESTS },
  { label: 'Settings', href: ADMIN_ROUTES.SETTINGS },
] as const;