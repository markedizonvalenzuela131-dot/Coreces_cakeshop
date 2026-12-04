// ============================================================================
// CorecesCake Bakery - Application Configuration
// ============================================================================

// -----------------------------------------------------------------------------
// Application Info
// -----------------------------------------------------------------------------

export const APP_INFO = {
  name: 'CorecesCake',
  tagline: 'Fresh artisan cakes made with love',
  description: 'Order delicious handcrafted cakes online for pickup at our bakery',
  version: '1.0.0',
  author: 'CorecesCake Team',
  url: 'https://corecescake.bakery',
  supportEmail: 'support@corecescake.bakery',
  phone: '+63 2 8123 4567',
  address: '123 Baker Street, Manila, Philippines',
} as const;

// -----------------------------------------------------------------------------
// Custom Cake Configuration
// -----------------------------------------------------------------------------

export interface CustomCakeOption {
  value: string;
  label: string;
  description?: string;
  price?: number;
}

export const CUSTOM_CAKE_OCCASIONS: CustomCakeOption[] = [
  { value: 'birthday', label: 'Birthday', description: 'Celebrate another trip around the sun' },
  { value: 'wedding', label: 'Wedding', description: 'Your special day deserves a masterpiece' },
  { value: 'anniversary', label: 'Anniversary', description: 'Commemorate your love story' },
  { value: 'graduation', label: 'Graduation', description: 'Celebrate academic achievements' },
  { value: 'baby-shower', label: 'Baby Shower', description: 'Welcome the little one' },
  { value: 'gender-reveal', label: 'Gender Reveal', description: 'Pink or blue? The sweetest surprise' },
  { value: 'corporate', label: 'Corporate Event', description: 'Impress clients & colleagues' },
  { value: 'holiday', label: 'Holiday', description: 'Christmas, New Year, Valentine\'s & more' },
  { value: 'just-because', label: 'Just Because', description: 'No occasion needed for cake!' },
  { value: 'other', label: 'Other', description: 'Something unique' },
];

export const CUSTOM_CAKE_SIZES: CustomCakeOption[] = [
  { value: '6-inch', label: '6" (6-8 servings)', description: 'Perfect for intimate gatherings', price: 1500 },
  { value: '8-inch', label: '8" (10-12 servings)', description: 'Standard celebration size', price: 2000 },
  { value: '10-inch', label: '10" (16-20 servings)', description: 'Large parties & events', price: 2800 },
  { value: '12-inch', label: '12" (24-30 servings)', description: 'Big celebrations', price: 3500 },
  { value: '2-tier', label: '2-Tier (30-40 servings)', description: 'Elegant weddings & milestones', price: 4200 },
  { value: '3-tier', label: '3-Tier (50-70 servings)', description: 'Grand weddings & events', price: 5000 },
  { value: 'custom', label: 'Custom Size', description: 'Describe your preferred dimensions' },
];

export const CUSTOM_CAKE_FLAVORS: CustomCakeOption[] = [
  { value: 'chocolate', label: 'Classic Chocolate', description: 'Rich Belgian dark chocolate', price: 0 },
  { value: 'vanilla', label: 'Vanilla Bean', description: 'Madagascar vanilla with buttercream', price: 0 },
  { value: 'red-velvet', label: 'Red Velvet', description: 'Classic with cream cheese frosting', price: 300 },
  { value: 'ube', label: 'Ube (Purple Yam)', description: 'Filipino favorite with ube halaya', price: 300 },
  { value: 'matcha', label: 'Matcha Green Tea', description: 'Premium Japanese matcha', price: 500 },
  { value: 'salted-caramel', label: 'Salted Caramel', description: 'Buttery caramel with sea salt', price: 300 },
  { value: 'lemon', label: 'Lemon Zest', description: 'Bright citrus with lemon curd', price: 200 },
  { value: 'strawberry', label: 'Fresh Strawberry', description: 'Real strawberry puree', price: 200 },
  { value: 'coffee', label: 'Espresso', description: 'Rich coffee with mocha notes', price: 200 },
  { value: 'mango', label: 'Philippine Mango', description: 'Sweet Carabao mango', price: 300 },
];

export const CUSTOM_CAKE_DESIGNS: CustomCakeOption[] = [
  { value: 'simple', label: 'Simple & Elegant', description: 'Clean lines, minimal decoration', price: 0 },
  { value: 'elegant', label: 'Elegant Floral', description: 'Fresh flowers & buttercream art', price: 500 },
  { value: 'themed', label: 'Themed Design', description: 'Custom theme (cartoon, hobby, etc.)', price: 800 },
  { value: 'sculpted', label: '3D Sculpted', description: 'Carved cake sculptures', price: 1200 },
  { value: 'tiered-wedding', label: 'Tiered Wedding', description: 'Multi-tier with intricate details', price: 1000 },
];

export const CUSTOM_CAKE_FROSTINGS: CustomCakeOption[] = [
  { value: 'buttercream', label: 'Swiss Meringue Buttercream', description: 'Silky smooth, not too sweet', price: 0 },
  { value: 'cream-cheese', label: 'Cream Cheese Frosting', description: 'Tangy & rich, perfect for red velvet', price: 200 },
  { value: 'fondant', label: 'Rolled Fondant', description: 'Smooth porcelain finish for sculpting', price: 500 },
  { value: 'ganache', label: 'Chocolate Ganache', description: 'Luxurious dark chocolate glaze', price: 300 },
  { value: 'whipped-cream', label: 'Stabilized Whipped Cream', description: 'Light & airy, less sweet', price: 150 },
  { value: 'mirror-glaze', label: 'Mirror Glaze', description: 'Glossy, reflective finish', price: 500 },
];

export const CUSTOM_CAKE_DECORATIONS: CustomCakeOption[] = [
  { value: 'fresh-flowers', label: 'Fresh Flowers', description: 'Seasonal blooms', price: 300 },
  { value: 'macarons', label: 'French Macarons', description: 'Assorted flavors', price: 400 },
  { value: 'berries', label: 'Fresh Berries', description: 'Strawberries, blueberries, raspberries', price: 300 },
  { value: 'gold-leaf', label: 'Edible Gold Leaf', description: 'Luxury accent', price: 500 },
  { value: 'chocolate-shards', label: 'Chocolate Shards', description: 'Artistic chocolate pieces', price: 300 },
  { value: 'meringue-kisses', label: 'Meringue Kisses', description: 'Colorful & sweet', price: 200 },
  { value: 'cake-topper', label: 'Custom Cake Topper', description: 'Acrylic or wooden name/age', price: 150 },
  { value: 'drip', label: 'Chocolate Drip', description: 'Ganache drip effect', price: 200 },
];

// -----------------------------------------------------------------------------
// Environment Configuration
// -----------------------------------------------------------------------------

const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

export const ENV = {
  // API Configuration
  API_BASE_URL: env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  API_TIMEOUT: parseInt(env.VITE_API_TIMEOUT || '30000', 10),

  // Authentication
  AUTH_TOKEN_KEY: env.VITE_AUTH_TOKEN_KEY || 'corecescake_auth_token',
  REFRESH_TOKEN_KEY: env.VITE_REFRESH_TOKEN_KEY || 'corecescake_refresh_token',
  TOKEN_EXPIRY_BUFFER: parseInt(env.VITE_TOKEN_EXPIRY_BUFFER || '300000', 10), // 5 minutes

  // Feature Flags
  ENABLE_ANALYTICS: env.VITE_ENABLE_ANALYTICS === 'true',
  ENABLE_PWA: env.VITE_ENABLE_PWA === 'true',
  ENABLE_DARK_MODE: env.VITE_ENABLE_DARK_MODE !== 'false',
  ENABLE_MOCK_DATA: env.VITE_ENABLE_MOCK_DATA !== 'false',

  // Pagination Defaults
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 12,
  PAGE_SIZE_OPTIONS: [12, 24, 48, 96],
  MAX_PAGE_SIZE: 100,

  // Debounce/Throttle
  DEBOUNCE_DELAY: 300,
  THROTTLE_DELAY: 100,

  // Toast/Notification
  TOAST_DURATION: 5000,
  MAX_TOASTS: 5,

  // File Upload
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_FILE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  ALLOWED_FILE_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],

  // Pickup Configuration
  PICKUP_ADVANCE_DAYS: 14,
  PICKUP_MAX_ORDERS_PER_SLOT: 5,
  PICKUP_TIME_SLOTS: [
    '08:00-09:00',
    '09:00-10:00',
    '10:00-11:00',
    '11:00-12:00',
    '12:00-13:00',
    '13:00-14:00',
    '14:00-15:00',
    '15:00-16:00',
    '16:00-17:00',
    '17:00-18:00',
  ] as const,

  // Currency
  CURRENCY_CODE: 'PHP',
  CURRENCY_SYMBOL: '₱',
  CURRENCY_LOCALE: 'en-PH',
  CURRENCY_DECIMAL_PLACES: 2,

  // Animation
  ANIMATION_FAST: 150,
  ANIMATION_NORMAL: 250,
  ANIMATION_SLOW: 350,

  // Breakpoints (matching Tailwind)
  BREAKPOINTS: {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    '2XL': 1536,
  },

  // Z-Index Scale
  Z_INDEX: {
    DROPDOWN: 100,
    STICKY: 200,
    MODAL: 300,
    POPOVER: 400,
    TOOLTIP: 500,
    TOAST: 600,
  },

  // Storage Keys
  STORAGE_KEYS: {
    AUTH_TOKEN: 'corecescake_auth_token',
    REFRESH_TOKEN: 'corecescake_refresh_token',
    USER_DATA: 'corecescake_user_data',
    CART: 'corecescake_cart',
    THEME: 'corecescake_theme',
    RECENT_SEARCHES: 'corecescake_recent_searches',
    VIEWED_PRODUCTS: 'corecescake_viewed_products',
    FAVORITES: 'corecescake_favorites',
  },

  // Validation
  VALIDATION: {
    MIN_PASSWORD_LENGTH: 8,
    MAX_NAME_LENGTH: 50,
    MAX_DESCRIPTION_LENGTH: 1000,
    MAX_REMARKS_LENGTH: 500,
    PHONE_MIN_LENGTH: 10,
    USERNAME_MIN_LENGTH: 3,
    USERNAME_MAX_LENGTH: 20,
  },

  // Regex Patterns
  REGEX: {
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE_PH: /^(\+63|0)[0-9]{10}$/,
    USERNAME: /^[a-zA-Z0-9_]{3,20}$/,
    PASSWORD_STRONG: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    PH_ZIP: /^\d{4}$/,
  },

  // Default Values
  DEFAULTS: {
    PRODUCT_IMAGE: '/placeholder-cake.svg',
    USER_AVATAR: null,
    CATEGORY_IMAGE: '/placeholder-category.svg',
    PAGINATION_PAGE: 1,
    PAGINATION_SIZE: 12,
    TOAST_DURATION: 5000,
    DEBOUNCE_DELAY: 300,
    THROTTLE_DELAY: 100,
  },

  // Shipping/Pickup
  SHIPPING: {
    PICKUP_FEE: 0,
    FREE_SHIPPING_THRESHOLD: 0,
  },

  // Date Formats
  DATE_FORMATS: {
    SHORT: 'MMM d, yyyy',
    LONG: 'MMMM d, yyyy',
    WITH_TIME: 'MMM d, yyyy h:mm a',
    ISO: 'yyyy-MM-dd',
    TIME_ONLY: 'h:mm a',
  },
} as const;

// -----------------------------------------------------------------------------
// Type Exports
// -----------------------------------------------------------------------------

export type EnvConfig = typeof ENV;