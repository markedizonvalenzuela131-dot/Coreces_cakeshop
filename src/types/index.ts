// ============================================================================
// CorecesCake Bakery - Type Definitions
// Comprehensive type definitions for the bakery application
// ============================================================================

// Re-export API types
export * from './api';

// Re-export Form types (excluding CategoryFormData which is defined below to match service expectations)
export {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  profileSchema,
  addressSchema,
  addToCartSchema,
  updateCartItemSchema,
  checkoutSchema,
  productSchema,
  categorySchema,
  orderStatusSchema,
  orderNoteSchema,
  pickupScheduleSchema,
  bulkPickupScheduleSchema,
  stockAdjustmentSchema,
  restockSchema,
  promotionSchema,
  adminCustomerSchema,
  customCakeSchema,
  contactSchema,
  newsletterSchema,
  type LoginFormData,
  type RegisterFormData,
  type ForgotPasswordFormData,
  type ResetPasswordFormData,
  type ChangePasswordFormData,
  type ProfileFormData,
  type AddressFormData,
  type AddToCartFormData,
  type UpdateCartItemFormData,
  type CheckoutFormData,
  type ProductFormData,
  type CategoryFormData,
  type OrderStatusFormData,
  type OrderNoteFormData,
  type BulkPickupScheduleFormData,
  type StockAdjustmentFormData,
  type RestockFormData,
  type PromotionFormData,
  type AdminCustomerFormData,
  type CustomCakeFormData,
  type ContactFormData,
  type NewsletterFormData,
  type FieldType,
  type FieldOption,
  type FormFieldConfig,
  type FormSectionConfig,
  type FormConfig,
  type FormState,
  type FormActions,
  type UseFormReturn,
  type ValidationResult,
  validateEmail,
  validatePhone,
  validatePassword,
  validatePostalCode,
  validateTimeSlot,
  validateDate,
  formSchemas,
  type FormSchemaName,
  type FormSchemaType,
} from './forms';

// -----------------------------------------------------------------------------
// Base Types
// -----------------------------------------------------------------------------

export type UUID = string;
export type ISODateString = string;
export type OrderStatusName = 'Pending' | 'Confirmed' | 'Preparing' | 'Ready for Pickup' | 'Completed' | 'Cancelled';
export type AccountStatus = 'Active' | 'Inactive' | 'Suspended';
export type AvailabilityStatus = 'Available' | 'Limited' | 'Out of Stock' | 'Discontinued';
export type NotificationType = 'Order Confirmation' | 'Status Update' | 'Ready for Pickup' | 'Promotion' | 'System';

// -----------------------------------------------------------------------------
// Toast Type
// -----------------------------------------------------------------------------
export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

// Alias for backward compatibility
export type Toast = ToastMessage;

// -----------------------------------------------------------------------------
// 1. Customer
// -----------------------------------------------------------------------------
export interface Customer {
  customerId: UUID;
  firstName: string;
  lastName: string;
  email: string;
  contactNumber: string;
  address: string;
  username: string;
  passwordHash: string; // Never expose in client state
  registrationDate: ISODateString;
  accountStatus: AccountStatus;
}

// Customer profile (safe for client)
export interface CustomerProfile {
  customerId: UUID;
  firstName: string;
  lastName: string;
  email: string;
  contactNumber: string;
  address: string;
  username: string;
  registrationDate: ISODateString;
  accountStatus: AccountStatus;
}

export interface CustomerRegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  contactNumber: string;
  address: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface CustomerLoginData {
  username: string;
  password: string;
}

// -----------------------------------------------------------------------------
// 2. Admin
// -----------------------------------------------------------------------------
export interface Admin {
  adminId: UUID;
  fullName: string;
  email: string;
  contactNumber: string;
  username: string;
  passwordHash: string;
  roleAccess: 'Super Admin' | 'Manager' | 'Staff';
  assignedDate: ISODateString;
}

export interface AdminProfile {
  adminId: UUID;
  fullName: string;
  email: string;
  contactNumber: string;
  username: string;
  roleAccess: 'Super Admin' | 'Manager' | 'Staff';
  assignedDate: ISODateString;
}

export interface AdminLoginData {
  username: string;
  password: string;
}

// -----------------------------------------------------------------------------
// 3. Cake Category
// -----------------------------------------------------------------------------
export interface CakeCategory {
  categoryId: UUID;
  categoryName: string;
  description: string;
  sortOrder: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  imageUrl?: string;
  isActive?: boolean;
  productCount?: number;
}

export interface CakeCategoryFormData {
  categoryName: string;
  description: string;
  sortOrder: number;
  imageUrl?: string;
  isActive: boolean;
}

// -----------------------------------------------------------------------------
// 4. Cake Product
// -----------------------------------------------------------------------------
export interface CakeProduct {
  productId: UUID;
  categoryId: UUID;
  productName: string;
  description: string;
  price: number; // in cents or decimal
  availabilityStatus: AvailabilityStatus;
  imageReference: string; // URL or path
  dateAdded: ISODateString;
  lastUpdated: ISODateString;
  // Relations (populated when needed)
  category?: CakeCategory;
}

export interface CakeProductFormData {
  categoryId: UUID;
  productName: string;
  description: string;
  price: number;
  availabilityStatus: AvailabilityStatus;
  imageReference: string;
}

export interface CakeProductWithCategory extends CakeProduct {
  category: CakeCategory;
}

// For display in catalog
export interface ProductCardData {
  productId: UUID;
  productName: string;
  description: string;
  price: number;
  imageReference: string;
  availabilityStatus: AvailabilityStatus;
  categoryName: string;
}

// -----------------------------------------------------------------------------
// 5. Cart
// -----------------------------------------------------------------------------
export interface Cart {
  cartId: UUID;
  customerId: UUID;
  sessionIdentifier: string;
  createdDate: ISODateString;
  lastModified: ISODateString;
  items?: CartItem[];
}

export interface CartSummary {
  cartId: UUID;
  itemCount: number;
  subtotal: number;
}

// -----------------------------------------------------------------------------
// 6. Cart Item
// -----------------------------------------------------------------------------
export interface CartItem {
  cartItemId: UUID;
  cartId: UUID;
  productId: UUID;
  quantity: number;
  subtotalCalculation: number; // price * quantity
  // Relations
  product?: CakeProduct;
}

export interface CartItemFormData {
  productId: UUID;
  quantity: number;
}

export interface CartItemWithProduct extends CartItem {
  product: CakeProduct;
}

// -----------------------------------------------------------------------------
// 7. Pickup Schedule
// -----------------------------------------------------------------------------
export interface PickupSchedule {
  pickupScheduleId: UUID;
  preferredDate: ISODateString; // Date only (YYYY-MM-DD)
  preferredTime: string; // Time range (e.g., "10:00-11:00")
  availabilityFlag: boolean;
  notes: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface PickupTimeSlot {
  startTime: string;
  endTime: string;
  label: string;
  isAvailable: boolean;
}

// -----------------------------------------------------------------------------
// 8. Order Status
// -----------------------------------------------------------------------------
export interface OrderStatus {
  orderStatusId: UUID;
  statusName: OrderStatusName;
  statusDescription: string;
  sortOrder: number;
}

export const ORDER_STATUSES: OrderStatus[] = [
  { orderStatusId: '1', statusName: 'Pending', statusDescription: 'Order received, awaiting confirmation', sortOrder: 1 },
  { orderStatusId: '2', statusName: 'Confirmed', statusDescription: 'Order confirmed by admin', sortOrder: 2 },
  { orderStatusId: '3', statusName: 'Preparing', statusDescription: 'Cake is being prepared', sortOrder: 3 },
  { orderStatusId: '4', statusName: 'Ready for Pickup', statusDescription: 'Order ready for customer pickup', sortOrder: 4 },
  { orderStatusId: '5', statusName: 'Completed', statusDescription: 'Order picked up and completed', sortOrder: 5 },
  { orderStatusId: '6', statusName: 'Cancelled', statusDescription: 'Order cancelled', sortOrder: 6 },
];

export function getOrderStatusById(id: UUID): OrderStatus | undefined {
  return ORDER_STATUSES.find(s => s.orderStatusId === id);
}

export function getOrderStatusByName(name: OrderStatusName): OrderStatus | undefined {
  return ORDER_STATUSES.find(s => s.statusName === name);
}

export function getNextOrderStatus(currentStatusId: UUID): OrderStatus | undefined {
  const current = getOrderStatusById(currentStatusId);
  if (!current) return undefined;
  return ORDER_STATUSES.find(s => s.sortOrder === current.sortOrder + 1);
}

export function getOrderStatusColor(statusName: OrderStatusName): string {
  switch (statusName) {
    case 'Pending': return 'badge-warning';
    case 'Confirmed': return 'badge-primary';
    case 'Preparing': return 'badge-secondary';
    case 'Ready for Pickup': return 'badge-success';
    case 'Completed': return 'badge-neutral';
    case 'Cancelled': return 'badge-neutral';
    default: return 'badge-neutral';
  }
}

// -----------------------------------------------------------------------------
// 9. Order
// -----------------------------------------------------------------------------
export interface Order {
  orderId: UUID;
  customerId: UUID;
  pickupScheduleId: UUID;
  orderStatusId: UUID;
  orderDate: ISODateString;
  totalAmount: number;
  remarks: string;
  // Relations
  customer?: CustomerProfile;
  pickupSchedule?: PickupSchedule;
  orderStatus?: OrderStatus;
  items?: OrderItem[];
}

export interface OrderFormData {
  pickupScheduleId: UUID;
  remarks: string;
}

export interface OrderWithDetails extends Order {
  customer: CustomerProfile;
  pickupSchedule: PickupSchedule;
  orderStatus: OrderStatus;
  items: OrderItemWithProduct[];
}

export interface OrderSummary {
  orderId: UUID;
  orderDate: ISODateString;
  totalAmount: number;
  statusName: OrderStatusName;
  itemCount: number;
  pickupDate: string;
  pickupTime: string;
}

// -----------------------------------------------------------------------------
// 10. Order Item
// -----------------------------------------------------------------------------
export interface OrderItem {
  orderItemId: UUID;
  orderId: UUID;
  productId: UUID;
  quantity: number;
  unitPriceAtOrder: number;
  lineTotal: number;
  // Relations
  product?: CakeProduct;
}

export interface OrderItemWithProduct extends OrderItem {
  product: CakeProduct;
}

// -----------------------------------------------------------------------------
// 11. Notification
// -----------------------------------------------------------------------------
export interface Notification {
  notificationId: UUID;
  customerId: UUID;
  orderId: UUID | null;
  messageContent: string;
  notificationType: NotificationType;
  dateTimeCreated: ISODateString;
  isRead: boolean;
}

export interface NotificationSummary {
  notificationId: UUID;
  messageContent: string;
  notificationType: NotificationType;
  dateTimeCreated: ISODateString;
  isRead: boolean;
  orderId?: UUID;
}

// -----------------------------------------------------------------------------
// API Response Types
// -----------------------------------------------------------------------------
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  categoryId?: UUID;
  availabilityStatus?: AvailabilityStatus;
  statusName?: OrderStatusName;
  dateFrom?: ISODateString;
  dateTo?: ISODateString;
  featured?: boolean;
  priceMin?: number;
  priceMax?: number;
}

// -----------------------------------------------------------------------------
// Form Validation Types (Zod schemas will use these)
// -----------------------------------------------------------------------------
export type CustomerRegistrationForm = CustomerRegistrationData;
export type CustomerLoginForm = CustomerLoginData;
export type AdminLoginForm = AdminLoginData;
export type CakeCategoryForm = CakeCategoryFormData;
export type CakeProductForm = CakeProductFormData;
export type CartItemForm = CartItemFormData;
export interface PickupScheduleFormData {
  preferredDate: string;
  preferredTime: string;
  availabilityFlag: boolean;
  notes: string;
}
export type PickupScheduleForm = PickupScheduleFormData;
export type OrderForm = OrderFormData;

// -----------------------------------------------------------------------------
// API Types (from database schemas)
// -----------------------------------------------------------------------------

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    timestamp: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  categoryId?: UUID;
  availabilityStatus?: AvailabilityStatus;
  statusName?: OrderStatusName;
  dateFrom?: ISODateString;
  dateTo?: ISODateString;
  featured?: boolean;
  priceMin?: number;
  priceMax?: number;
}

export interface SortParams {
  field: string;
  direction: 'asc' | 'desc';
}

// -----------------------------------------------------------------------------
// Request/Response Types
// -----------------------------------------------------------------------------

export interface LoginRequest {
  username: string;
  password: string;
  role: 'customer' | 'admin';
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: AuthUser;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: 'Bearer';
  };
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  contactNumber: string;
  address: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponse {
  user: CustomerProfile;
  message: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  contactNumber?: string;
  address?: string;
  avatar?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AddressRequest {
  label: string;
  street: string;
  city: string;
  province: string;
  zipCode: string;
  isDefault?: boolean;
}

export interface AddressResponse {
  addressId: UUID;
  label: string;
  street: string;
  city: string;
  province: string;
  zipCode: string;
  isDefault: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CreateOrderRequest {
  pickupScheduleId: UUID;
  remarks?: string;
  promotionCode?: string;
}

export interface CreateOrderResponse {
  order: OrderWithDetails;
  paymentIntent?: {
    paymentIntentId: string;
    clientSecret: string;
  };
}

export interface UpdateOrderStatusRequest {
  orderStatusId: UUID;
  note?: string;
}

export interface CancelOrderRequest {
  reason: string;
}

export interface CreatePickupScheduleRequest {
  preferredDate: string;
  preferredTime: string;
  notes?: string;
}

export interface UpdatePickupScheduleRequest {
  preferredDate?: string;
  preferredTime?: string;
  availabilityFlag?: boolean;
  notes?: string;
}

export interface CreateProductRequest {
  categoryId: UUID;
  productName: string;
  description: string;
  price: number;
  availabilityStatus: AvailabilityStatus;
  imageReference: string;
}

export interface UpdateProductRequest {
  categoryId?: UUID;
  productName?: string;
  description?: string;
  price?: number;
  availabilityStatus?: AvailabilityStatus;
  imageReference?: string;
}

export interface CreateCategoryRequest {
  categoryName: string;
  description: string;
  sortOrder: number;
  imageUrl?: string;
}

export interface UpdateCategoryRequest {
  categoryName?: string;
  description?: string;
  sortOrder?: number;
  imageUrl?: string;
  isActive?: boolean;
}

export interface CreatePromotionRequest {
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed' | 'free_pickup' | 'bogo' | 'bundle';
  value: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  startDate: ISODateString;
  endDate: ISODateString;
  applicableCategories?: UUID[];
  applicableProducts?: UUID[];
  customerSegments?: string[];
  isStackable: boolean;
}

export interface UpdatePromotionRequest {
  name?: string;
  description?: string;
  value?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  startDate?: ISODateString;
  endDate?: ISODateString;
  applicableCategories?: UUID[];
  applicableProducts?: UUID[];
  customerSegments?: string[];
  isStackable?: boolean;
  status?: 'active' | 'inactive' | 'scheduled' | 'expired';
}

export interface ValidatePromotionRequest {
  code: string;
  orderAmount: number;
  productIds?: UUID[];
  categoryIds?: UUID[];
  customerId?: UUID;
}

export interface ValidatePromotionResponse {
  valid: boolean;
  promotion?: Promotion;
  discountAmount: number;
  error?: string;
}

export interface PaymentIntentRequest {
  orderId: UUID;
  amount: number;
  currency: string;
  method: string;
  returnUrl?: string;
}

export interface PaymentIntentResponse {
  paymentIntentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  status: string;
}

export interface ProcessPaymentRequest {
  paymentIntentId: string;
  paymentMethodId?: string;
}

export interface RefundRequest {
  paymentId: UUID;
  amount?: number;
  reason: string;
}

export interface StockAdjustmentRequest {
  productId: UUID;
  adjustmentType: 'increase' | 'decrease' | 'set';
  quantity: number;
  reason: string;
}

export interface BulkStockAdjustmentRequest {
  adjustments: StockAdjustmentRequest[];
}

export interface ReorderLevelRequest {
  productId: UUID;
  reorderLevel: number;
  maxStockLevel?: number;
}

export interface ExportRequest {
  format: 'csv' | 'excel' | 'pdf';
  filters?: FilterParams;
  fields?: string[];
}

// -----------------------------------------------------------------------------
// Form Types
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// Promotion Types
// -----------------------------------------------------------------------------

export type PromotionType = 'percentage' | 'fixed' | 'free_pickup' | 'bogo' | 'bundle';
export type PromotionStatus = 'active' | 'inactive' | 'scheduled' | 'expired';
export type CustomerSegment = 'new' | 'returning' | 'vip' | 'all';

export interface Promotion {
  promotionId: UUID;
  code: string;
  name: string;
  description: string;
  type: PromotionType;
  value: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usageCount: number;
  startDate: ISODateString;
  endDate: ISODateString;
  status: PromotionStatus;
  applicableCategories?: UUID[];
  applicableProducts?: UUID[];
  customerSegments?: CustomerSegment[];
  isStackable: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface PromotionUsage {
  promotionId: UUID;
  orderId: UUID;
  customerId: UUID;
  discountAmount: number;
  usedAt: ISODateString;
}

// -----------------------------------------------------------------------------
// Payment Types
// -----------------------------------------------------------------------------

export type PaymentMethod = 'cash_on_pickup' | 'gcash' | 'paymaya' | 'bank_transfer' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';

export interface Payment {
  paymentId: UUID;
  orderId: UUID;
  orderNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  paidAt?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  refundedAmount?: number;
  refundedAt?: ISODateString;
  refundReason?: string;
}

export interface PaymentMethodDetails {
  type: PaymentMethod;
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  gcashNumber?: string;
  paymayaNumber?: string;
  bankName?: string;
  accountLast4?: string;
}

// -----------------------------------------------------------------------------
// Inventory Types
// -----------------------------------------------------------------------------

export type InventoryStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued';

export interface InventoryItem {
  inventoryId: UUID;
  productId: UUID;
  productName: string;
  categoryName: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  maxStockLevel: number;
  unitCost: number;
  lastRestocked: ISODateString;
  status: InventoryStatus;
}

export interface StockAdjustment {
  adjustmentId: UUID;
  productId: UUID;
  productName: string;
  adjustmentType: 'increase' | 'decrease' | 'set';
  quantity: number;
  reason: string;
  adjustedBy: string;
  adjustedAt: ISODateString;
}

export interface InventoryAlert {
  productId: UUID;
  productName: string;
  currentStock: number;
  reorderLevel: number;
  severity: 'info' | 'warning' | 'critical';
}

// -----------------------------------------------------------------------------
// Analytics Types
// -----------------------------------------------------------------------------

export interface RevenueAnalytics {
  totalRevenue: number;
  revenueByPeriod: Array<{ period: string; revenue: number; orders: number }>;
  revenueByCategory: Array<{ categoryName: string; revenue: number; percentage: number }>;
  revenueByProduct: Array<{ productId: UUID; productName: string; revenue: number; quantity: number }>;
  averageOrderValue: number;
}

export interface CustomerAnalytics {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  customerRetentionRate: number;
  averageOrdersPerCustomer: number;
  topCustomers: Array<{
    customerId: UUID;
    customerName: string;
    totalOrders: number;
    totalSpent: number;
    lastOrderDate: ISODateString;
  }>;
  customersByRegistrationPeriod: Array<{ period: string; count: number }>;
}

export interface ProductAnalytics {
  topSellingProducts: Array<{
    productId: UUID;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
    averageRating?: number;
  }>;
  worstSellingProducts: Array<{
    productId: UUID;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
  }>;
  productsByCategory: Array<{
    categoryName: string;
    productCount: number;
    totalQuantitySold: number;
    totalRevenue: number;
  }>;
  inventoryStatus: ProductInventoryStatus[];
}

export interface OrderAnalytics {
  totalOrders: number;
  ordersByStatus: Array<{ status: string; count: number; percentage: number }>;
  ordersByPeriod: Array<{ period: string; count: number }>;
  averageOrderValue: number;
  averagePreparationTime: number;
  cancellationRate: number;
  fulfillmentRate: number;
}

export interface PickupAnalytics {
  totalPickups: number;
  pickupsByPeriod: Array<{ period: string; count: number }>;
  pickupsByTimeSlot: Array<{ timeSlot: string; count: number; utilization: number }>;
  averageOrdersPerSlot: number;
  noShowRate: number;
}

export interface DashboardMetrics {
  revenue: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    thisYear: number;
    growthRate: number;
  };
  orders: {
    today: number;
    thisWeek: number;
    thisMonth: number;
    pending: number;
    preparing: number;
    ready: number;
  };
  customers: {
    total: number;
    newThisMonth: number;
    activeThisMonth: number;
  };
  inventory: {
    lowStockItems: number;
    outOfStockItems: number;
    totalValue: number;
  };
}

// -----------------------------------------------------------------------------
// Custom Request Types
// -----------------------------------------------------------------------------

export type CustomRequestStatus = 'submitted' | 'quoted' | 'confirmed' | 'in_progress' | 'ready' | 'completed' | 'cancelled';

export interface CustomRequest {
  requestId: UUID;
  customerId: UUID;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  occasion: string;
  description: string;
  preferredDate: ISODateString;
  budgetMin?: number;
  budgetMax?: number;
  flavorPreferences?: string[];
  designReferences?: string[];
  status: CustomRequestStatus;
  quotedPrice?: number;
  adminNotes?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// -----------------------------------------------------------------------------
// UI Component Types
// -----------------------------------------------------------------------------

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  render?: (value: unknown, row: T) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface TableAction<T> {
  label: string;
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: (row: T) => boolean;
  hidden?: (row: T) => boolean;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  description?: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
}

export interface MenuItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  badge?: string | number;
  children?: MenuItem[];
  divider?: boolean;
  disabled?: boolean;
}

export interface TabConfig {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface StepConfig {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  completed?: boolean;
  active?: boolean;
  error?: boolean;
}

// -----------------------------------------------------------------------------
// UI State Types
// -----------------------------------------------------------------------------
export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

export interface ModalState {
  isOpen: boolean;
  data?: unknown;
}

// -----------------------------------------------------------------------------
// Dashboard/Analytics Types
// -----------------------------------------------------------------------------
export interface SalesAnalytics {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  ordersByStatus: Record<OrderStatusName, number>;
  revenueByCategory: Record<string, number>;
  topProducts: Array<{ productId: UUID; productName: string; quantity: number; revenue: number }>;
  ordersOverTime: Array<{ date: string; orders: number; revenue: number }>;
}

export interface ProductInventoryStatus {
  productId: UUID;
  productName: string;
  categoryName: string;
  availabilityStatus: AvailabilityStatus;
  totalOrdered: number;
  revenue: number;
}

// -----------------------------------------------------------------------------
// Auth Context Types
// -----------------------------------------------------------------------------
export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: UUID;
  role: UserRole;
  name: string;
  email: string;
  avatar?: string;
}

export interface AdminSettings {
  settingId: UUID;
  storeName: string;
  supportEmail: string;
  phone: string;
  address: string;
  theme: 'light' | 'soft-pink';
  compactSidebar: boolean;
  emailNotifications: boolean;
  orderAlerts: boolean;
  lowStockAlerts: boolean;
  promotionAlerts: boolean;
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: CustomerLoginData | AdminLoginData, role: UserRole) => Promise<void>;
  register: (data: CustomerRegistrationData) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<AuthUser>) => Promise<void>;
}

// ============================================================================
// Utility Functions
// ============================================================================

// NOTE: formatCurrency and formatCurrencyRaw are intentionally NOT exported here.
// Use the versions from '@/lib/utils' or '@/utils' instead.
// The versions here had different behavior (dividing by 100 for cents) which
// caused maintenance hazards and potential display bugs.

export function formatDate(dateString: ISODateString, options?: Intl.DateTimeFormatOptions): string {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };
  return new Date(dateString).toLocaleDateString('en-PH', options ?? defaultOptions);
}

export function formatDateTime(dateString: ISODateString): string {
  return new Date(dateString).toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(timeString: string): string {
  // Convert 24-hour format to 12-hour with AM/PM
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function calculateCartTotals(items: CartItemWithProduct[]): { subtotal: number; itemCount: number } {
  return items.reduce(
    (acc, item) => ({
      subtotal: acc.subtotal + item.subtotalCalculation,
      itemCount: acc.itemCount + item.quantity,
    }),
    { subtotal: 0, itemCount: 0 }
  );
}

export function calculateOrderTotals(items: OrderItemWithProduct[]): { total: number; itemCount: number } {
  return items.reduce(
    (acc, item) => ({
      total: acc.total + item.lineTotal,
      itemCount: acc.itemCount + item.quantity,
    }),
    { total: 0, itemCount: 0 }
  );
}