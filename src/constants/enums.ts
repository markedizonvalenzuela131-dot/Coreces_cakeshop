// ============================================================================
// CorecesCake Bakery - Application Enums
// ============================================================================

// -----------------------------------------------------------------------------
// User Roles
// -----------------------------------------------------------------------------

export enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
  MANAGER = 'manager',
  STAFF = 'staff',
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.CUSTOMER]: 'Customer',
  [UserRole.ADMIN]: 'Admin',
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.MANAGER]: 'Manager',
  [UserRole.STAFF]: 'Staff',
};

export const USER_ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  [UserRole.CUSTOMER]: ['view_products', 'place_order', 'view_own_orders', 'manage_profile'],
  [UserRole.STAFF]: ['view_products', 'place_order', 'view_own_orders', 'manage_profile', 'manage_pickup'],
  [UserRole.MANAGER]: ['view_products', 'place_order', 'view_own_orders', 'manage_profile', 'manage_pickup', 'manage_products', 'manage_orders', 'view_analytics'],
  [UserRole.ADMIN]: ['view_products', 'place_order', 'view_own_orders', 'manage_profile', 'manage_pickup', 'manage_products', 'manage_orders', 'view_analytics', 'manage_categories', 'manage_users'],
  [UserRole.SUPER_ADMIN]: ['*'],
};

// -----------------------------------------------------------------------------
// Order Status
// -----------------------------------------------------------------------------

export enum OrderStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  PREPARING = 'Preparing',
  READY_FOR_PICKUP = 'Ready for Pickup',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'Pending',
  [OrderStatus.CONFIRMED]: 'Confirmed',
  [OrderStatus.PREPARING]: 'Preparing',
  [OrderStatus.READY_FOR_PICKUP]: 'Ready for Pickup',
  [OrderStatus.COMPLETED]: 'Completed',
  [OrderStatus.CANCELLED]: 'Cancelled',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'warning',
  [OrderStatus.CONFIRMED]: 'primary',
  [OrderStatus.PREPARING]: 'secondary',
  [OrderStatus.READY_FOR_PICKUP]: 'success',
  [OrderStatus.COMPLETED]: 'neutral',
  [OrderStatus.CANCELLED]: 'error',
};

export const ORDER_STATUS_ICONS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'Clock',
  [OrderStatus.CONFIRMED]: 'CheckCircle',
  [OrderStatus.PREPARING]: 'ChefHat',
  [OrderStatus.READY_FOR_PICKUP]: 'PackageCheck',
  [OrderStatus.COMPLETED]: 'CheckCircle2',
  [OrderStatus.CANCELLED]: 'XCircle',
};

export const ORDER_STATUS_PROGRESS: Record<OrderStatus, number> = {
  [OrderStatus.PENDING]: 10,
  [OrderStatus.CONFIRMED]: 30,
  [OrderStatus.PREPARING]: 50,
  [OrderStatus.READY_FOR_PICKUP]: 80,
  [OrderStatus.COMPLETED]: 100,
  [OrderStatus.CANCELLED]: 0,
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.COMPLETED,
];

// -----------------------------------------------------------------------------
// Product Availability
// -----------------------------------------------------------------------------

export enum AvailabilityStatus {
  AVAILABLE = 'Available',
  LIMITED = 'Limited',
  OUT_OF_STOCK = 'Out of Stock',
  DISCONTINUED = 'Discontinued',
}

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  [AvailabilityStatus.AVAILABLE]: 'Available',
  [AvailabilityStatus.LIMITED]: 'Limited',
  [AvailabilityStatus.OUT_OF_STOCK]: 'Out of Stock',
  [AvailabilityStatus.DISCONTINUED]: 'Discontinued',
};

export const AVAILABILITY_COLORS: Record<AvailabilityStatus, string> = {
  [AvailabilityStatus.AVAILABLE]: 'success',
  [AvailabilityStatus.LIMITED]: 'warning',
  [AvailabilityStatus.OUT_OF_STOCK]: 'error',
  [AvailabilityStatus.DISCONTINUED]: 'neutral',
};

// -----------------------------------------------------------------------------
// Account Status
// -----------------------------------------------------------------------------

export enum AccountStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
  SUSPENDED = 'Suspended',
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'Active',
  [AccountStatus.INACTIVE]: 'Inactive',
  [AccountStatus.SUSPENDED]: 'Suspended',
};

export const ACCOUNT_STATUS_COLORS: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'success',
  [AccountStatus.INACTIVE]: 'neutral',
  [AccountStatus.SUSPENDED]: 'error',
};

// -----------------------------------------------------------------------------
// Notification Types
// -----------------------------------------------------------------------------

export enum NotificationType {
  ORDER_CONFIRMATION = 'Order Confirmation',
  STATUS_UPDATE = 'Status Update',
  READY_FOR_PICKUP = 'Ready for Pickup',
  PROMOTION = 'Promotion',
  SYSTEM = 'System',
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  [NotificationType.ORDER_CONFIRMATION]: 'Order Confirmation',
  [NotificationType.STATUS_UPDATE]: 'Status Update',
  [NotificationType.READY_FOR_PICKUP]: 'Ready for Pickup',
  [NotificationType.PROMOTION]: 'Promotion',
  [NotificationType.SYSTEM]: 'System',
};

export const NOTIFICATION_TYPE_ICONS: Record<NotificationType, string> = {
  [NotificationType.ORDER_CONFIRMATION]: 'CheckCircle',
  [NotificationType.STATUS_UPDATE]: 'AlertCircle',
  [NotificationType.READY_FOR_PICKUP]: 'PackageCheck',
  [NotificationType.PROMOTION]: 'Gift',
  [NotificationType.SYSTEM]: 'Info',
};

// -----------------------------------------------------------------------------
// Payment Methods
// -----------------------------------------------------------------------------

export enum PaymentMethod {
  CASH_ON_PICKUP = 'Cash on Pickup',
  GCASH = 'GCash',
  PAYMAYA = 'PayMaya',
  BANK_TRANSFER = 'Bank Transfer',
  CARD = 'Credit/Debit Card',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH_ON_PICKUP]: 'Cash on Pickup',
  [PaymentMethod.GCASH]: 'GCash',
  [PaymentMethod.PAYMAYA]: 'PayMaya',
  [PaymentMethod.BANK_TRANSFER]: 'Bank Transfer',
  [PaymentMethod.CARD]: 'Credit/Debit Card',
};

// -----------------------------------------------------------------------------
// Payment Status
// -----------------------------------------------------------------------------

export enum PaymentStatus {
  PENDING = 'Pending',
  PAID = 'Paid',
  FAILED = 'Failed',
  REFUNDED = 'Refunded',
  PARTIALLY_REFUNDED = 'Partially Refunded',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'Pending',
  [PaymentStatus.PAID]: 'Paid',
  [PaymentStatus.FAILED]: 'Failed',
  [PaymentStatus.REFUNDED]: 'Refunded',
  [PaymentStatus.PARTIALLY_REFUNDED]: 'Partially Refunded',
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'warning',
  [PaymentStatus.PAID]: 'success',
  [PaymentStatus.FAILED]: 'error',
  [PaymentStatus.REFUNDED]: 'neutral',
  [PaymentStatus.PARTIALLY_REFUNDED]: 'secondary',
};

// -----------------------------------------------------------------------------
// Promotion Types
// -----------------------------------------------------------------------------

export enum PromotionType {
  PERCENTAGE = 'Percentage',
  FIXED_AMOUNT = 'Fixed Amount',
  FREE_PICKUP = 'Free Pickup',
  BUY_ONE_GET_ONE = 'Buy One Get One',
  BUNDLE = 'Bundle',
}

export const PROMOTION_TYPE_LABELS: Record<PromotionType, string> = {
  [PromotionType.PERCENTAGE]: 'Percentage Discount',
  [PromotionType.FIXED_AMOUNT]: 'Fixed Amount Discount',
  [PromotionType.FREE_PICKUP]: 'Free Pickup',
  [PromotionType.BUY_ONE_GET_ONE]: 'Buy One Get One',
  [PromotionType.BUNDLE]: 'Bundle Deal',
};

// -----------------------------------------------------------------------------
// Promotion Status
// -----------------------------------------------------------------------------

export enum PromotionStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
  SCHEDULED = 'Scheduled',
  EXPIRED = 'Expired',
}

export const PROMOTION_STATUS_LABELS: Record<PromotionStatus, string> = {
  [PromotionStatus.ACTIVE]: 'Active',
  [PromotionStatus.INACTIVE]: 'Inactive',
  [PromotionStatus.SCHEDULED]: 'Scheduled',
  [PromotionStatus.EXPIRED]: 'Expired',
};

export const PROMOTION_STATUS_COLORS: Record<PromotionStatus, string> = {
  [PromotionStatus.ACTIVE]: 'success',
  [PromotionStatus.INACTIVE]: 'neutral',
  [PromotionStatus.SCHEDULED]: 'primary',
  [PromotionStatus.EXPIRED]: 'error',
};

// -----------------------------------------------------------------------------
// Inventory Status
// -----------------------------------------------------------------------------

export enum InventoryStatus {
  IN_STOCK = 'In Stock',
  LOW_STOCK = 'Low Stock',
  OUT_OF_STOCK = 'Out of Stock',
  DISCONTINUED = 'Discontinued',
}

export const INVENTORY_STATUS_LABELS: Record<InventoryStatus, string> = {
  [InventoryStatus.IN_STOCK]: 'In Stock',
  [InventoryStatus.LOW_STOCK]: 'Low Stock',
  [InventoryStatus.OUT_OF_STOCK]: 'Out of Stock',
  [InventoryStatus.DISCONTINUED]: 'Discontinued',
};

export const INVENTORY_STATUS_COLORS: Record<InventoryStatus, string> = {
  [InventoryStatus.IN_STOCK]: 'success',
  [InventoryStatus.LOW_STOCK]: 'warning',
  [InventoryStatus.OUT_OF_STOCK]: 'error',
  [InventoryStatus.DISCONTINUED]: 'neutral',
};

// -----------------------------------------------------------------------------
// Custom Request Status
// -----------------------------------------------------------------------------

export enum CustomRequestStatus {
  SUBMITTED = 'Submitted',
  QUOTED = 'Quoted',
  CONFIRMED = 'Confirmed',
  IN_PROGRESS = 'In Progress',
  READY = 'Ready',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export const CUSTOM_REQUEST_STATUS_LABELS: Record<CustomRequestStatus, string> = {
  [CustomRequestStatus.SUBMITTED]: 'Submitted',
  [CustomRequestStatus.QUOTED]: 'Quoted',
  [CustomRequestStatus.CONFIRMED]: 'Confirmed',
  [CustomRequestStatus.IN_PROGRESS]: 'In Progress',
  [CustomRequestStatus.READY]: 'Ready for Pickup',
  [CustomRequestStatus.COMPLETED]: 'Completed',
  [CustomRequestStatus.CANCELLED]: 'Cancelled',
};

export const CUSTOM_REQUEST_STATUS_COLORS: Record<CustomRequestStatus, string> = {
  [CustomRequestStatus.SUBMITTED]: 'primary',
  [CustomRequestStatus.QUOTED]: 'secondary',
  [CustomRequestStatus.CONFIRMED]: 'primary',
  [CustomRequestStatus.IN_PROGRESS]: 'secondary',
  [CustomRequestStatus.READY]: 'success',
  [CustomRequestStatus.COMPLETED]: 'neutral',
  [CustomRequestStatus.CANCELLED]: 'error',
};

// -----------------------------------------------------------------------------
// Sort Directions
// -----------------------------------------------------------------------------

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

// -----------------------------------------------------------------------------
// Theme Modes
// -----------------------------------------------------------------------------

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

// -----------------------------------------------------------------------------
// Language/Locale
// -----------------------------------------------------------------------------

export enum Locale {
  EN_PH = 'en-PH',
  EN_US = 'en-US',
  FIL_PH = 'fil-PH',
}

// -----------------------------------------------------------------------------
// API Response Status
// -----------------------------------------------------------------------------

export enum ApiResponseStatus {
  SUCCESS = 'success',
  ERROR = 'error',
  LOADING = 'loading',
}

// -----------------------------------------------------------------------------
// Export all enums as a single object for convenience
// -----------------------------------------------------------------------------

export const Enums = {
  UserRole,
  OrderStatus,
  AvailabilityStatus,
  AccountStatus,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  PromotionType,
  PromotionStatus,
  InventoryStatus,
  CustomRequestStatus,
  SortDirection,
  ThemeMode,
  Locale,
  ApiResponseStatus,
} as const;