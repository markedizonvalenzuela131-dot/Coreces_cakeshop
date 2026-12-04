// ============================================================================
// CorecesCake - Form Types
// Form validation schemas, form field types, and form state management
// ============================================================================

import { z } from 'zod';

// -----------------------------------------------------------------------------
// Zod Validation Schemas
// -----------------------------------------------------------------------------

// Auth Forms
export const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required').min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  contactNumber: z.string().optional().refine(
    (val) => !val || /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/.test(val.replace(/\s/g, '')),
    'Invalid phone number format'
  ),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms and conditions' }) }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// Profile Forms
export const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  contactNumber: z.string().optional().refine(
    (val) => !val || /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/.test(val.replace(/\s/g, '')),
    'Invalid phone number format'
  ),
  dateOfBirth: z.string().optional().refine(
    (val) => !val || !isNaN(Date.parse(val)),
    'Invalid date format'
  ).optional(),
});

export const addressSchema = z.object({
  label: z.string().min(1, 'Label is required').max(30, 'Label too long'),
  recipientName: z.string().min(1, 'Recipient name is required').max(100, 'Name too long'),
  contactNumber: z.string().min(1, 'Contact number is required').regex(
    /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/,
    'Invalid phone number format'
  ),
  streetAddress: z.string().min(1, 'Street address is required').max(200, 'Address too long'),
  barangay: z.string().min(1, 'Barangay is required').max(100, 'Barangay too long'),
  city: z.string().min(1, 'City is required').max(100, 'City too long'),
  province: z.string().min(1, 'Province is required').max(100, 'Province too long'),
  postalCode: z.string().min(1, 'Postal code is required').regex(/^\d{4}$/, 'Postal code must be 4 digits'),
  isDefault: z.boolean().optional(),
});

// Cart & Checkout Forms
export const addToCartSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(99, 'Quantity too high'),
  customizations: z.array(z.object({
    customizationId: z.string(),
    value: z.string(),
  })).optional(),
});

export const updateCartItemSchema = z.object({
  cartItemId: z.string().min(1, 'Cart item is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(99, 'Quantity too high'),
});

export const checkoutSchema = z.object({
  // Pickup or delivery
  fulfillmentType: z.enum(['pickup', 'delivery']),
  // Pickup details
  pickupScheduleId: z.string().optional(),
  // Delivery details
  deliveryAddressId: z.string().optional(),
  // Payment
  paymentMethod: z.enum(['cash_on_delivery', 'gcash', 'paymaya', 'card', 'bank_transfer']),
  // Optional
  notes: z.string().max(500, 'Notes too long').optional(),
  promotionCode: z.string().optional(),
}).refine((data) => {
  if (data.fulfillmentType === 'pickup') return !!data.pickupScheduleId;
  if (data.fulfillmentType === 'delivery') return !!data.deliveryAddressId;
  return true;
}, {
  message: 'Please select a pickup schedule or delivery address',
  path: ['fulfillmentType'],
});

// Product Forms (Admin)
export const productSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(100, 'Name too long'),
  description: z.string().min(1, 'Description is required').max(5000, 'Description too long'),
  shortDescription: z.string().min(1, 'Short description is required').max(500, 'Short description too long'),
  basePrice: z.number().min(0, 'Price must be positive').max(999999, 'Price too high'),
  salePrice: z.number().min(0, 'Sale price must be positive').max(999999, 'Sale price too high').optional(),
  categoryId: z.string().min(1, 'Category is required'),
  images: z.array(z.object({
    url: z.string().url('Invalid image URL'),
    alt: z.string().max(200, 'Alt text too long'),
    isPrimary: z.boolean(),
    sortOrder: z.number().int().min(0),
  })).min(1, 'At least one image is required'),
  availability: z.enum(['Available', 'Limited', 'Out of Stock', 'Discontinued']),
  stockQuantity: z.number().int().min(0, 'Stock cannot be negative').max(9999, 'Stock too high'),
  isFeatured: z.boolean(),
  isCustomizable: z.boolean(),
  tags: z.array(z.string()).optional(),
  allergens: z.array(z.string()).optional(),
  dietaryInfo: z.array(z.string()).optional(),
  preparationTime: z.number().int().min(0, 'Preparation time cannot be negative').max(1440, 'Preparation time too high'),
  shelfLife: z.number().int().min(1, 'Shelf life must be at least 1 day').max(365, 'Shelf life too high'),
}).refine((data) => {
  if (data.salePrice !== undefined && data.salePrice >= data.basePrice) {
    return false;
  }
  return true;
}, {
  message: 'Sale price must be less than base price',
  path: ['salePrice'],
});

export const categorySchema = z.object({
  categoryName: z.string().min(1, 'Category name is required').max(50, 'Name too long'),
  description: z.string().max(1000, 'Description too long').default(''),
  imageUrl: z.string().url('Invalid image URL').optional().or(z.literal('')),
  sortOrder: z.number().int().min(1, 'Sort order must be positive'),
  isActive: z.boolean(),
});

// Order Forms (Admin)
export const orderStatusSchema = z.object({
  orderId: z.string().min(1, 'Order is required'),
  status: z.enum(['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Completed', 'Cancelled']),
  notes: z.string().max(1000, 'Notes too long').optional(),
});

export const orderNoteSchema = z.object({
  orderId: z.string().min(1, 'Order is required'),
  note: z.string().min(1, 'Note is required').max(1000, 'Note too long'),
  isCustomerVisible: z.boolean().optional(),
});

// Pickup Schedule Forms (Admin)
export const pickupScheduleSchema = z.object({
  date: z.string().min(1, 'Date is required').refine(
    (val) => !isNaN(Date.parse(val)),
    'Invalid date format'
  ),
  timeSlot: z.string().min(1, 'Time slot is required').regex(
    /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]-([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
    'Invalid time slot format (HH:MM-HH:MM)'
  ),
  maxOrders: z.number().int().min(1, 'Must allow at least 1 order').max(100, 'Too many orders per slot'),
  isPeakHour: z.boolean().optional(),
  notes: z.string().max(500, 'Notes too long').optional(),
});

export const bulkPickupScheduleSchema = z.object({
  schedules: z.array(pickupScheduleSchema).min(1, 'At least one schedule required').max(50, 'Too many schedules'),
});

// Inventory Forms (Admin)
export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  adjustment: z.number().int().min(-9999, 'Adjustment too large').max(9999, 'Adjustment too large'),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason too long'),
  reference: z.string().max(100, 'Reference too long').optional(),
});

export const restockSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(9999, 'Quantity too high'),
  supplierId: z.string().optional(),
  unitCost: z.number().min(0, 'Cost cannot be negative').optional(),
  notes: z.string().max(500, 'Notes too long').optional(),
});

// Promotion Forms (Admin)
export const promotionSchema = z.object({
  code: z.string().min(1, 'Code is required').max(20, 'Code too long').regex(/^[A-Z0-9_-]+$/, 'Code must be uppercase letters, numbers, underscores, or hyphens'),
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  type: z.enum(['percentage', 'fixed', 'buy_x_get_y', 'free_shipping']),
  value: z.number().min(0, 'Value must be positive'),
  minOrderAmount: z.number().min(0, 'Minimum order amount cannot be negative').optional(),
  maxDiscount: z.number().min(0, 'Maximum discount cannot be negative').optional(),
  usageLimit: z.number().int().min(1, 'Usage limit must be at least 1').optional(),
  perCustomerLimit: z.number().int().min(1, 'Per customer limit must be at least 1').optional(),
  applicableCategories: z.array(z.string()).optional(),
  applicableProducts: z.array(z.string()).optional(),
  excludedCategories: z.array(z.string()).optional(),
  excludedProducts: z.array(z.string()).optional(),
  startDate: z.string().min(1, 'Start date is required').refine(
    (val) => !isNaN(Date.parse(val)),
    'Invalid start date'
  ),
  endDate: z.string().min(1, 'End date is required').refine(
    (val) => !isNaN(Date.parse(val)),
    'Invalid end date'
  ),
  isStackable: z.boolean(),
}).refine((data) => new Date(data.startDate) < new Date(data.endDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
}).refine((data) => {
  if (data.type === 'percentage' && data.value > 100) return false;
  if (data.type === 'fixed' && data.value <= 0) return false;
  return true;
}, {
  message: 'Invalid value for promotion type',
  path: ['value'],
});

// Customer Forms (Admin)
export const adminCustomerSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  contactNumber: z.string().optional().refine(
    (val) => !val || /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/.test(val.replace(/\s/g, '')),
    'Invalid phone number format'
  ),
  dateOfBirth: z.string().optional().refine(
    (val) => !val || !isNaN(Date.parse(val)),
    'Invalid date format'
  ),
  accountStatus: z.enum(['Active', 'Inactive', 'Suspended']),
});

// Custom Cake Forms
export const customCakeSchema = z.object({
  occasion: z.string().min(1, 'Occasion is required').max(100, 'Occasion too long'),
  theme: z.string().max(100, 'Theme too long').optional(),
  flavor: z.string().min(1, 'Flavor is required'),
  filling: z.string().optional(),
  frosting: z.string().min(1, 'Frosting is required'),
  size: z.enum(['6-inch', '8-inch', '10-inch', '12-inch', '2-tier', '3-tier', 'custom']),
  cakeShape: z.enum(['round', 'square', 'heart', 'rectangle', 'other']),
  customSize: z.string().trim().optional(),
  servings: z.number().int().min(1, 'Must serve at least 1 person').max(200, 'Too many servings'),
  designStyle: z.string().min(1, 'Please select a design style'),
  designDescription: z.string().max(2000, 'Description too long').optional(),
  decorations: z.array(z.string()).optional(),
  preferredColors: z.string().max(100, 'Color preferences too long').optional(),
  cakeMessage: z.string().max(200, 'Cake message too long').optional(),
  referenceImages: z.array(z.string().url('Invalid image URL')).max(5, 'Maximum 5 reference images').optional(),
  dietaryRequirements: z.array(z.string()).optional(),
  allergens: z.array(z.string()).optional(),
  pickupDate: z.string().min(1, 'Pickup date is required').refine(
    (val) => !isNaN(Date.parse(val)),
    'Invalid date format'
  ),
  pickupTime: z.string().min(1, 'Pickup time is required').regex(
    /^([01]?\d|2[0-3]):[0-5]\d-([01]?\d|2[0-3]):[0-5]\d$/,
    'Select a valid one-hour pickup window'
  ),
  fulfillmentMethod: z.enum(['pickup', 'delivery']),
  deliveryAddress: z.string().max(500, 'Address is too long').optional(),
  budget: z.number().min(1000, 'Minimum budget is ₱1,000').max(5000, 'Maximum budget is ₱5,000').optional(),
  contactName: z.string().min(1, 'Contact name is required').max(100, 'Name too long'),
  contactEmail: z.string().min(1, 'Contact email is required').email('Invalid email address'),
  contactPhone: z.string().min(1, 'Contact phone is required').refine(
    (value) => /^\+?\d{7,15}$/.test(value.replace(/[\s().-]/g, '')),
    'Enter a valid phone number'
  ),
}).refine((data) => {
  if (data.size === 'custom' && !data.customSize) return false;
  return true;
}, {
  message: 'Custom size is required when size is custom',
  path: ['customSize'],
}).refine((data) => {
  return data.fulfillmentMethod !== 'delivery' || !!data.deliveryAddress?.trim();
}, {
  message: 'Delivery address is required',
  path: ['deliveryAddress'],
}).refine((data) => {
  const [startTime] = data.pickupTime.split('-');
  const pickupAt = new Date(`${data.pickupDate}T${startTime}:00`);
  return pickupAt.getTime() >= Date.now() + 48 * 60 * 60 * 1000;
}, {
  message: 'Choose a pickup time at least 48 hours from now',
  path: ['pickupDate'],
});

// Contact Form
export const contactSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().optional().refine(
    (val) => !val || /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/.test(val.replace(/\s/g, '')),
    'Invalid phone number format'
  ),
  subject: z.string().min(1, 'Subject is required').max(200, 'Subject too long'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(5000, 'Message too long'),
});

// Newsletter Form
export const newsletterSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
});

// -----------------------------------------------------------------------------
// Form Type Inferences
// -----------------------------------------------------------------------------

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
export type ProfileFormData = z.infer<typeof profileSchema>;
export type AddressFormData = z.infer<typeof addressSchema>;
export type AddToCartFormData = z.infer<typeof addToCartSchema>;
export type UpdateCartItemFormData = z.infer<typeof updateCartItemSchema>;
export type CheckoutFormData = z.infer<typeof checkoutSchema>;
export type ProductFormData = z.infer<typeof productSchema>;
export type CategoryFormData = z.infer<typeof categorySchema>;
export type OrderStatusFormData = z.infer<typeof orderStatusSchema>;
export type OrderNoteFormData = z.infer<typeof orderNoteSchema>;
export type PickupScheduleFormData = z.infer<typeof pickupScheduleSchema>;
export type BulkPickupScheduleFormData = z.infer<typeof bulkPickupScheduleSchema>;
export type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>;
export type RestockFormData = z.infer<typeof restockSchema>;
export type PromotionFormData = z.infer<typeof promotionSchema>;
export type AdminCustomerFormData = z.infer<typeof adminCustomerSchema>;
export type CustomCakeFormData = z.infer<typeof customCakeSchema>;
export type ContactFormData = z.infer<typeof contactSchema>;
export type NewsletterFormData = z.infer<typeof newsletterSchema>;

// -----------------------------------------------------------------------------
// Form Field Types (for dynamic forms)
// -----------------------------------------------------------------------------

export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'tel'
  | 'url'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'date'
  | 'time'
  | 'datetime-local'
  | 'file'
  | 'image'
  | 'color'
  | 'range'
  | 'hidden';

export interface FieldOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface FormFieldConfig {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  accept?: string; // for file inputs
  multiple?: boolean; // for file inputs
  rows?: number; // for textarea
  helpText?: string;
  dependsOn?: string; // conditional field
  showWhen?: string | string[]; // value(s) that trigger visibility
}

export interface FormSectionConfig {
  title: string;
  description?: string;
  fields: FormFieldConfig[];
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export interface FormConfig {
  id: string;
  title: string;
  description?: string;
  sections: FormSectionConfig[];
  submitLabel?: string;
  cancelLabel?: string;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
}

// -----------------------------------------------------------------------------
// Form State Types
// -----------------------------------------------------------------------------

export interface FormState<T = Record<string, unknown>> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  dirty: Partial<Record<keyof T, boolean>>;
  isSubmitting: boolean;
  isSubmitted: boolean;
  submitCount: number;
  isValid: boolean;
  isDirty: boolean;
}

export interface FormActions<T = Record<string, unknown>> {
  setValue: (name: keyof T, value: unknown) => void;
  setValues: (values: Partial<T>) => void;
  setError: (name: keyof T, error: string) => void;
  setErrors: (errors: Partial<Record<keyof T, string>>) => void;
  clearError: (name: keyof T) => void;
  clearErrors: () => void;
  setTouched: (name: keyof T, touched?: boolean) => void;
  setFieldTouched: (name: keyof T) => void;
  setAllTouched: () => void;
  validateField: (name: keyof T) => Promise<boolean>;
  validateForm: () => Promise<boolean>;
  resetForm: (values?: Partial<T>) => void;
  handleSubmit: (onSubmit: (values: T) => Promise<void>) => (event?: React.FormEvent) => Promise<void>;
}

// -----------------------------------------------------------------------------
// Form Hook Return Types
// -----------------------------------------------------------------------------

export interface UseFormReturn<T extends Record<string, unknown>> extends FormState<T>, FormActions<T> {
  // Field-level helpers
  getFieldProps: (name: keyof T) => {
    name: keyof T;
    value: T[keyof T];
    onChange: (value: unknown) => void;
    onBlur: () => void;
    error?: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
  };
  getFieldError: (name: keyof T) => string | undefined;
  getFieldTouched: (name: keyof T) => boolean;
  getFieldDirty: (name: keyof T) => boolean;
}

// -----------------------------------------------------------------------------
// Validation Helpers
// -----------------------------------------------------------------------------

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('One number');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('One special character');
  return { valid: errors.length === 0, errors };
}

export function validatePostalCode(postalCode: string): boolean {
  return /^\d{4}$/.test(postalCode);
}

export function validateTimeSlot(timeSlot: string): boolean {
  return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]-([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(timeSlot);
}

export function validateDate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

// -----------------------------------------------------------------------------
// Schema Registry (for dynamic form generation)
// -----------------------------------------------------------------------------

export const formSchemas = {
  login: loginSchema,
  register: registerSchema,
  forgotPassword: forgotPasswordSchema,
  resetPassword: resetPasswordSchema,
  changePassword: changePasswordSchema,
  profile: profileSchema,
  address: addressSchema,
  addToCart: addToCartSchema,
  updateCartItem: updateCartItemSchema,
  checkout: checkoutSchema,
  product: productSchema,
  category: categorySchema,
  orderStatus: orderStatusSchema,
  orderNote: orderNoteSchema,
  pickupSchedule: pickupScheduleSchema,
  bulkPickupSchedule: bulkPickupScheduleSchema,
  stockAdjustment: stockAdjustmentSchema,
  restock: restockSchema,
  promotion: promotionSchema,
  adminCustomer: adminCustomerSchema,
  customCake: customCakeSchema,
  contact: contactSchema,
  newsletter: newsletterSchema,
} as const;

export type FormSchemaName = keyof typeof formSchemas;
export type FormSchemaType<T extends FormSchemaName> = z.infer<typeof formSchemas[T]>;