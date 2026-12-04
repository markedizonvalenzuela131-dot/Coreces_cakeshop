// ============================================================================
// CorecesCake - API Types
// API response types, request/response shapes, and pagination
// ============================================================================

// -----------------------------------------------------------------------------
// Generic API Response
// -----------------------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  field?: string;
}

export interface ResponseMeta {
  timestamp: string;
  requestId: string;
  version: string;
}

// -----------------------------------------------------------------------------
// Pagination
// -----------------------------------------------------------------------------

export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPaginationParams {
  cursor?: string;
  limit: number;
}

export interface CursorPaginatedResponse<T> {
  items: T[];
  nextCursor?: string;
  hasMore: boolean;
}

// -----------------------------------------------------------------------------
// Filter & Search
// -----------------------------------------------------------------------------

export interface FilterParams {
  search?: string;
  filters?: Record<string, string | number | boolean | (string | number)[]>;
  dateFrom?: string;
  dateTo?: string;
  featured?: boolean;
  priceMin?: number;
  priceMax?: number;
}

export interface SearchParams extends PaginationParams, FilterParams {}

// -----------------------------------------------------------------------------
// Common Request Types
// -----------------------------------------------------------------------------

export interface IdParam {
  id: string;
}

export interface BulkActionRequest {
  ids: string[];
  action: string;
}

export interface ExportRequest {
  format: 'csv' | 'xlsx' | 'pdf';
  filters?: FilterParams;
  fields?: string[];
}

// -----------------------------------------------------------------------------
// Auth API Types
// -----------------------------------------------------------------------------

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  contactNumber?: string;
  acceptTerms: boolean;
}

export interface RegisterResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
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

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  contactNumber?: string;
  role: 'customer' | 'admin';
  accountStatus: 'Active' | 'Inactive' | 'Suspended';
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

// -----------------------------------------------------------------------------
// Product API Types
// -----------------------------------------------------------------------------

export interface ProductListParams extends SearchParams {
  categoryId?: string;
  availability?: string;
  priceMin?: number;
  priceMax?: number;
  featured?: boolean;
  tags?: string[];
}

export interface ProductResponse {
  productId: string;
  name: string;
  description: string;
  shortDescription: string;
  basePrice: number;
  salePrice?: number;
  categoryId: string;
  categoryName: string;
  images: ProductImage[];
  thumbnail: string;
  availability: 'Available' | 'Limited' | 'Out of Stock' | 'Discontinued';
  stockQuantity: number;
  isFeatured: boolean;
  isCustomizable: boolean;
  tags: string[];
  allergens: string[];
  dietaryInfo: string[];
  preparationTime: number; // in minutes
  shelfLife: number; // in days
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  shortDescription: string;
  basePrice: number;
  salePrice?: number;
  categoryId: string;
  images: Omit<ProductImage, 'id'>[];
  availability: ProductResponse['availability'];
  stockQuantity: number;
  isFeatured: boolean;
  isCustomizable: boolean;
  tags: string[];
  allergens: string[];
  dietaryInfo: string[];
  preparationTime: number;
  shelfLife: number;
}

export interface UpdateProductRequest extends Partial<CreateProductRequest> {
  productId: string;
}

export interface BulkUpdateProductsRequest {
  ids: string[];
  updates: Partial<CreateProductRequest>;
}

// -----------------------------------------------------------------------------
// Category API Types
// -----------------------------------------------------------------------------

export interface CategoryResponse {
  categoryId: string;
  name: string;
  description: string;
  image: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  description: string;
  image: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface UpdateCategoryRequest extends Partial<CreateCategoryRequest> {
  categoryId: string;
}

// -----------------------------------------------------------------------------
// Order API Types
// -----------------------------------------------------------------------------

export interface OrderListParams extends SearchParams {
  customerId?: string;
  status?: string;
  paymentStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
}

export interface OrderResponse {
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItemResponse[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  status: OrderStatusName;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  pickupSchedule?: PickupScheduleResponse;
  deliveryAddress?: AddressResponse;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface OrderItemResponse {
  orderItemId: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  customizations: OrderCustomizationResponse[];
  subtotal: number;
}

export interface OrderCustomizationResponse {
  customizationId: string;
  name: string;
  value: string;
  additionalPrice: number;
}

export interface CreateOrderRequest {
  customerId: string;
  items: CreateOrderItemRequest[];
  pickupScheduleId?: string;
  deliveryAddressId?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  promotionCode?: string;
}

export interface CreateOrderItemRequest {
  productId: string;
  quantity: number;
  customizations?: CreateOrderCustomizationRequest[];
}

export interface CreateOrderCustomizationRequest {
  customizationId: string;
  value: string;
}

export interface UpdateOrderRequest {
  orderId: string;
  status?: OrderStatusName;
  paymentStatus?: PaymentStatus;
  notes?: string;
  pickupScheduleId?: string;
}

export interface OrderStatusHistoryResponse {
  id: string;
  orderId: string;
  status: OrderStatusName;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

// Type imports for order statuses
import type { OrderStatusName, PaymentStatus, PaymentMethod } from './index';

// -----------------------------------------------------------------------------
// Cart API Types
// -----------------------------------------------------------------------------

export interface CartResponse {
  cartId: string;
  customerId?: string;
  sessionId?: string;
  items: CartItemResponse[];
  subtotal: number;
  itemCount: number;
  updatedAt: string;
  expiresAt?: string;
}

export interface CartItemResponse {
  cartItemId: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  salePrice?: number;
  customizations: CartItemCustomizationResponse[];
  subtotal: number;
  availability: 'Available' | 'Limited' | 'Out of Stock';
  maxQuantity: number;
}

export interface CartItemCustomizationResponse {
  customizationId: string;
  name: string;
  value: string;
  additionalPrice: number;
}

export interface AddToCartRequest {
  productId: string;
  quantity: number;
  customizations?: CreateOrderCustomizationRequest[];
}

export interface UpdateCartItemRequest {
  cartItemId: string;
  quantity: number;
}

export interface MergeCartRequest {
  sessionId: string;
}

// -----------------------------------------------------------------------------
// Customer API Types
// -----------------------------------------------------------------------------

export interface CustomerListParams extends SearchParams {
  status?: 'Active' | 'Inactive' | 'Suspended';
  hasOrders?: boolean;
}

export interface CustomerResponse {
  customerId: string;
  email: string;
  firstName: string;
  lastName: string;
  contactNumber?: string;
  dateOfBirth?: string;
  accountStatus: 'Active' | 'Inactive' | 'Suspended';
  emailVerified: boolean;
  registrationDate: string;
  lastLoginAt?: string;
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  favoriteCategory?: string;
  addresses: AddressResponse[];
  preferences: CustomerPreferencesResponse;
}

export interface AddressResponse {
  addressId: string;
  label: string;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  barangay: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  coordinates?: { lat: number; lng: number };
}

export interface CreateAddressRequest {
  label: string;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  barangay: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault?: boolean;
  coordinates?: { lat: number; lng: number };
}

export interface UpdateAddressRequest extends Partial<CreateAddressRequest> {
  addressId: string;
}

export interface CustomerPreferencesResponse {
  newsletter: boolean;
  smsNotifications: boolean;
  emailNotifications: boolean;
  marketingEmails: boolean;
  language: string;
  currency: string;
}

export interface UpdateCustomerPreferencesRequest {
  newsletter?: boolean;
  smsNotifications?: boolean;
  emailNotifications?: boolean;
  marketingEmails?: boolean;
  language?: string;
  currency?: string;
}

export interface CreateCustomerRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  contactNumber?: string;
  dateOfBirth?: string;
  accountStatus?: 'Active' | 'Inactive' | 'Suspended';
}

export interface UpdateCustomerRequest extends Partial<CreateCustomerRequest> {
  customerId: string;
}

// -----------------------------------------------------------------------------
// Pickup Schedule API Types
// -----------------------------------------------------------------------------

export interface PickupScheduleListParams extends SearchParams {
  dateFrom?: string;
  dateTo?: string;
  status?: 'Available' | 'Full' | 'Closed';
}

export interface PickupScheduleResponse {
  scheduleId: string;
  date: string;
  timeSlot: string;
  maxOrders: number;
  currentOrders: number;
  status: 'Available' | 'Full' | 'Closed';
  isPeakHour: boolean;
  notes?: string;
}

export interface CreatePickupScheduleRequest {
  date: string;
  timeSlot: string;
  maxOrders: number;
  isPeakHour?: boolean;
  notes?: string;
}

export interface UpdatePickupScheduleRequest extends Partial<CreatePickupScheduleRequest> {
  scheduleId: string;
}

export interface BulkCreatePickupSchedulesRequest {
  schedules: CreatePickupScheduleRequest[];
}

// -----------------------------------------------------------------------------
// Inventory API Types
// -----------------------------------------------------------------------------

export interface InventoryListParams extends SearchParams {
  productId?: string;
  lowStock?: boolean;
  categoryId?: string;
}

export interface InventoryResponse {
  inventoryId: string;
  productId: string;
  productName: string;
  productImage: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  maxStock: number;
  unit: string;
  lastRestockedAt?: string;
  lastUpdatedAt: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface StockAdjustmentRequest {
  productId: string;
  adjustment: number; // positive for add, negative for remove
  reason: string;
  reference?: string;
}

export interface RestockRequest {
  productId: string;
  quantity: number;
  supplierId?: string;
  unitCost?: number;
  notes?: string;
}

export interface InventoryTransactionResponse {
  transactionId: string;
  productId: string;
  productName: string;
  type: 'in' | 'out' | 'adjustment' | 'waste' | 'return';
  quantity: number,
  previousStock: number;
  newStock: number;
  reason: string;
  reference?: string;
  performedBy: string;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Payment API Types
// -----------------------------------------------------------------------------

export interface PaymentListParams extends SearchParams {
  orderId?: string;
  customerId?: string;
  status?: string;
  method?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
}

export interface PaymentResponse {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  gatewayResponse?: Record<string, unknown>;
  paidAt?: string;
  createdAt: string;
  refundedAt?: string;
  refundAmount?: number;
  refundReason?: string;
}

export interface CreatePaymentRequest {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
}

export interface RefundRequest {
  paymentId: string;
  amount?: number; // partial refund if specified
  reason: string;
}

// -----------------------------------------------------------------------------
// Promotion API Types
// -----------------------------------------------------------------------------

export interface PromotionListParams extends SearchParams {
  status?: 'active' | 'inactive' | 'expired' | 'scheduled';
  type?: 'percentage' | 'fixed' | 'buy_x_get_y' | 'free_shipping';
  dateFrom?: string;
  dateTo?: string;
}

export interface PromotionResponse {
  promotionId: string;
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed' | 'buy_x_get_y' | 'free_shipping';
  value: number; // percentage (0-100) or fixed amount
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usageCount: number;
  perCustomerLimit?: number;
  applicableCategories?: string[];
  applicableProducts?: string[];
  excludedCategories?: string[];
  excludedProducts?: string[];
  startDate: string;
  endDate: string;
  status: 'active' | 'inactive' | 'expired' | 'scheduled';
  isStackable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePromotionRequest {
  code: string;
  name: string;
  description: string;
  type: PromotionResponse['type'];
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  perCustomerLimit?: number;
  applicableCategories?: string[];
  applicableProducts?: string[];
  excludedCategories?: string[];
  excludedProducts?: string[];
  startDate: string;
  endDate: string;
  isStackable: boolean;
}

export interface UpdatePromotionRequest extends Partial<CreatePromotionRequest> {
  promotionId: string;
}

export interface ValidatePromotionRequest {
  code: string;
  orderAmount: number;
  customerId?: string;
  productIds?: string[];
  categoryIds?: string[];
}

export interface ValidatePromotionResponse {
  valid: boolean;
  promotion?: PromotionResponse;
  discountAmount: number;
  error?: string;
}

// -----------------------------------------------------------------------------
// Analytics API Types
// -----------------------------------------------------------------------------

export interface AnalyticsParams {
  dateFrom: string;
  dateTo: string;
  granularity?: 'hour' | 'day' | 'week' | 'month';
  categoryId?: string;
  productId?: string;
}

export interface SalesAnalyticsResponse {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  revenueGrowth: number; // percentage
  ordersGrowth: number; // percentage
  revenueByPeriod: PeriodData[];
  revenueByCategory: CategoryData[];
  revenueByProduct: ProductData[];
  topProducts: TopProductData[];
  ordersByStatus: StatusData[];
  ordersByPaymentMethod: PaymentMethodData[];
}

export interface CustomerAnalyticsResponse {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  customerGrowth: number;
  customersByStatus: StatusData[];
  customersByRegistrationPeriod: PeriodData[];
  topCustomers: TopCustomerData[];
  averageCustomerLifetimeValue: number;
  customerRetentionRate: number;
}

export interface ProductAnalyticsResponse {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  topSellingProducts: TopProductData[];
  revenueByProduct: ProductData[];
  viewsByProduct: ProductViewData[];
  conversionByProduct: ProductConversionData[];
  inventoryTurnover: InventoryTurnoverData[];
}

export interface PeriodData {
  period: string;
  value: number;
  previousValue?: number;
  growth?: number;
}

export interface CategoryData {
  categoryId: string;
  categoryName: string;
  revenue: number;
  orders: number;
  percentage: number;
}

export interface ProductData {
  productId: string;
  productName: string;
  revenue: number;
  quantitySold: number;
  orders: number;
}

export interface TopProductData extends ProductData {
  rank: number;
}

export interface StatusData {
  status: string;
  count: number;
  percentage: number;
}

export interface PaymentMethodData {
  method: string;
  count: number;
  amount: number;
  percentage: number;
}

export interface TopCustomerData {
  customerId: string;
  customerName: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
}

export interface ProductViewData {
  productId: string;
  productName: string;
  views: number;
  uniqueVisitors: number;
}

export interface ProductConversionData {
  productId: string;
  productName: string;
  views: number;
  orders: number;
  conversionRate: number;
}

export interface InventoryTurnoverData {
  productId: string;
  productName: string;
  averageStock: number;
  unitsSold: number;
  turnoverRate: number;
  daysOfInventory: number;
}

// -----------------------------------------------------------------------------
// Webhook API Types
// -----------------------------------------------------------------------------

export interface WebhookEvent {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
  processedAt?: string;
  retryCount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface WebhookSubscription {
  id: string;
  url: string;
  events: string[];
  secret: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// -----------------------------------------------------------------------------
// File Upload API Types
// -----------------------------------------------------------------------------

export interface UploadResponse {
  fileId: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface UploadParams {
  folder?: string;
  maxSize?: number;
  allowedTypes?: string[];
}