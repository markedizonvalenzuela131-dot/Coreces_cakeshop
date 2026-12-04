// ============================================================================
// CorecesCake Bakery - Utility Constants
// Moved from src/utils/constants.ts to src/utils/constants.ts (in utils folder)
// ============================================================================

// -----------------------------------------------------------------------------
// Application Constants
// -----------------------------------------------------------------------------

export const APP_CONSTANTS = {
  NAME: 'CorecesCake',
  VERSION: '1.0.0',
  DESCRIPTION: 'Fresh artisan cakes made with love',
} as const;

// -----------------------------------------------------------------------------
// Storage Keys
// -----------------------------------------------------------------------------

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'corecescake_auth_token',
  REFRESH_TOKEN: 'corecescake_refresh_token',
  USER_DATA: 'corecescake_user_data',
  CART: 'corecescake_cart',
  THEME: 'corecescake_theme',
  RECENT_SEARCHES: 'corecescake_recent_searches',
  VIEWED_PRODUCTS: 'corecescake_viewed_products',
  FAVORITES: 'corecescake_favorites',
} as const;

// -----------------------------------------------------------------------------
// Animation Durations (ms)
// -----------------------------------------------------------------------------

export const ANIMATION_DURATION = {
  FAST: 150,
  NORMAL: 250,
  SLOW: 350,
  EXTRA_SLOW: 500,
} as const;

// -----------------------------------------------------------------------------
// Breakpoints (matching Tailwind)
// -----------------------------------------------------------------------------

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536,
} as const;

// -----------------------------------------------------------------------------
// Z-Index Scale
// -----------------------------------------------------------------------------

export const Z_INDEX = {
  DROPDOWN: 100,
  STICKY: 200,
  MODAL: 300,
  POPOVER: 400,
  TOOLTIP: 500,
  TOAST: 600,
} as const;

// -----------------------------------------------------------------------------
// Regex Patterns
// -----------------------------------------------------------------------------

export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_PH: /^(\+63|0)[0-9]{10}$/,
  USERNAME: /^[a-zA-Z0-9_]{3,20}$/,
  PASSWORD_STRONG: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  PH_ZIP: /^\d{4}$/,
  URL: /^https?:\/\/.+/,
  CREDIT_CARD: /^\d{13,19}$/,
  CVV: /^\d{3,4}$/,
  EXPIRY: /^(0[1-9]|1[0-2])\/\d{2}$/,
} as const;

// -----------------------------------------------------------------------------
// Default Values
// -----------------------------------------------------------------------------

export const DEFAULT_VALUES = {
  PRODUCT_IMAGE: '/placeholder-cake.svg',
  USER_AVATAR: null,
  CATEGORY_IMAGE: '/placeholder-category.svg',
  PAGINATION_PAGE: 1,
  PAGINATION_SIZE: 12,
  TOAST_DURATION: 5000,
  DEBOUNCE_DELAY: 300,
  THROTTLE_DELAY: 100,
} as const;

// -----------------------------------------------------------------------------
// Date/Time Constants
// -----------------------------------------------------------------------------

export const DATE_TIME = {
  TIMEZONE: 'Asia/Manila',
  LOCALE: 'en-PH',
  DATE_FORMATS: {
    SHORT: 'MMM d, yyyy',
    MEDIUM: 'MMM d, yyyy',
    LONG: 'MMMM d, yyyy',
    FULL: 'EEEE, MMMM d, yyyy',
    ISO: 'yyyy-MM-dd',
    TIME: 'h:mm a',
    DATETIME: 'MMM d, yyyy h:mm a',
  },
} as const;

// -----------------------------------------------------------------------------
// Currency Constants
// -----------------------------------------------------------------------------

export const CURRENCY = {
  CODE: 'PHP',
  SYMBOL: '₱',
  LOCALE: 'en-PH',
  DECIMAL_PLACES: 2,
} as const;

// -----------------------------------------------------------------------------
// Validation Constants
// -----------------------------------------------------------------------------

export const VALIDATION_RULES = {
  MIN_PASSWORD_LENGTH: 8,
  MAX_NAME_LENGTH: 50,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_REMARKS_LENGTH: 500,
  PHONE_MIN_LENGTH: 10,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 20,
  MIN_QUANTITY: 1,
  MAX_QUANTITY: 99,
  MIN_PRICE: 0,
  MAX_PRICE: 99999999,
} as const;

// -----------------------------------------------------------------------------
// File Upload Constants
// -----------------------------------------------------------------------------

export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_SIZE_MB: 5,
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  MAX_DIMENSIONS: { width: 4000, height: 4000 },
} as const;

// -----------------------------------------------------------------------------
// Pagination Constants
// -----------------------------------------------------------------------------

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 12,
  PAGE_SIZE_OPTIONS: [12, 24, 48, 96],
  MAX_PAGE_SIZE: 100,
} as const;

// -----------------------------------------------------------------------------
// Debounce/Throttle Constants
// -----------------------------------------------------------------------------

export const DEBOUNCE = {
  SEARCH: 300,
  INPUT: 150,
  RESIZE: 250,
  SCROLL: 100,
} as const;

export const THROTTLE = {
  SCROLL: 100,
  RESIZE: 250,
  API_CALL: 1000,
} as const;

// -----------------------------------------------------------------------------
// Toast/Notification Constants
// -----------------------------------------------------------------------------

export const TOAST = {
  DEFAULT_DURATION: 5000,
  ERROR_DURATION: 8000,
  SUCCESS_DURATION: 3000,
  WARNING_DURATION: 6000,
  MAX_VISIBLE: 5,
  POSITION: 'bottom-right' as const,
} as const;

// -----------------------------------------------------------------------------
// Modal Constants
// -----------------------------------------------------------------------------

export const MODAL = {
  ANIMATION_DURATION: 250,
  BACKDROP_BLUR: 'sm',
  CLOSE_ON_BACKDROP_CLICK: true,
  CLOSE_ON_ESCAPE: true,
} as const;

// -----------------------------------------------------------------------------
// Dropdown Constants
// -----------------------------------------------------------------------------

export const DROPDOWN = {
  ANIMATION_DURATION: 150,
  OFFSET: 8,
  PLACEMENT: 'bottom-start' as const,
} as const;

// -----------------------------------------------------------------------------
// Form Constants
// -----------------------------------------------------------------------------

export const FORM = {
  VALIDATION_DELAY: 300,
  SUBMIT_DEBOUNCE: 500,
  AUTO_SAVE_DELAY: 2000,
} as const;

// -----------------------------------------------------------------------------
// Image Constants
// -----------------------------------------------------------------------------

export const IMAGE = {
  PLACEHOLDER_PRODUCT: '/placeholder-cake.svg',
  PLACEHOLDER_CATEGORY: '/placeholder-category.svg',
  PLACEHOLDER_AVATAR: '/placeholder-avatar.svg',
  THUMBNAIL_SIZE: 100,
  PREVIEW_SIZE: 400,
  MAX_WIDTH: 1920,
  MAX_HEIGHT: 1080,
  QUALITY: 0.85,
} as const;

// -----------------------------------------------------------------------------
// SEO Constants
// -----------------------------------------------------------------------------

export const SEO = {
  DEFAULT_TITLE: 'CorecesCake - Fresh Artisan Cakes',
  DEFAULT_DESCRIPTION: 'Order delicious handcrafted cakes online for pickup at our bakery',
  DEFAULT_OG_IMAGE: '/og-image.jpg',
  TWITTER_CARD: 'summary_large_image',
} as const;

// -----------------------------------------------------------------------------
// Feature Flags
// -----------------------------------------------------------------------------

export const FEATURE_FLAGS = {
  ENABLE_DARK_MODE: true,
  ENABLE_PWA: false,
  ENABLE_ANALYTICS: false,
  ENABLE_MOCK_DATA: true,
  ENABLE_REVIEWS: true,
  ENABLE_WISHLIST: true,
  ENABLE_CUSTOM_CAKES: true,
  ENABLE_LOYALTY: false,
} as const;

// -----------------------------------------------------------------------------
// Error Messages
// -----------------------------------------------------------------------------

export const ERROR_MESSAGES = {
  GENERIC: 'Something went wrong. Please try again.',
  NETWORK: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access denied.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION: 'Please check your input and try again.',
  SERVER_ERROR: 'Server error. Please try again later.',
  TIMEOUT: 'Request timed out. Please try again.',
  FILE_TOO_LARGE: 'File size exceeds the maximum allowed.',
  FILE_TYPE_NOT_ALLOWED: 'File type not allowed.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
} as const;

// -----------------------------------------------------------------------------
// Success Messages
// -----------------------------------------------------------------------------

export const SUCCESS_MESSAGES = {
  SAVED: 'Changes saved successfully.',
  CREATED: 'Created successfully.',
  UPDATED: 'Updated successfully.',
  DELETED: 'Deleted successfully.',
  SENT: 'Sent successfully.',
  COPIED: 'Copied to clipboard.',
  LOGGED_IN: 'Welcome back!',
  LOGGED_OUT: 'You have been logged out.',
  REGISTERED: 'Account created successfully.',
  PASSWORD_RESET: 'Password reset email sent.',
  ORDER_PLACED: 'Order placed successfully!',
  PAYMENT_SUCCESS: 'Payment processed successfully.',
} as const;