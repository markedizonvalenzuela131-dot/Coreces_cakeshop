// ============================================================================
// CorecesCake Bakery - Currency Utilities
// ============================================================================

import { ENV } from '@/constants/config';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface Money {
  amount: number; // in cents (smallest currency unit)
  currency: string;
}

export interface PriceBreakdown {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
}

// -----------------------------------------------------------------------------
// Core Currency Functions
// -----------------------------------------------------------------------------

/**
 * Convert amount from cents to dollars/pesos
 */
export function centsToCurrency(cents: number): number {
  return cents / 100;
}

/**
 * Convert amount from dollars/pesos to cents
 */
export function currencyToCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Format money object as string
 */
export function formatMoney(money: Money): string {
  return formatCurrency(centsToCurrency(money.amount), money.currency as 'PHP');
}

/**
 * Format amount in cents as currency string
 */
export function formatCurrency(amountInCents: number, currency = ENV.CURRENCY_CODE): string {
  return new Intl.NumberFormat(ENV.CURRENCY_LOCALE, {
    style: 'currency',
    currency: currency as Intl.NumberFormatOptions['currency'],
    minimumFractionDigits: ENV.CURRENCY_DECIMAL_PLACES,
  }).format(centsToCurrency(amountInCents));
}

/**
 * Format amount in cents as compact currency string
 */
export function formatCurrencyCompact(amountInCents: number, currency = ENV.CURRENCY_CODE): string {
  return new Intl.NumberFormat(ENV.CURRENCY_LOCALE, {
    style: 'currency',
    currency,
    notation: 'compact',
    compactDisplay: 'short',
  }).format(centsToCurrency(amountInCents));
}

/**
 * Parse currency string to cents
 */
export function parseCurrency(value: string, currency = ENV.CURRENCY_CODE): number {
  // Remove currency symbol and non-numeric characters except decimal point
  const cleaned = value.replace(/[^\d.,-]/g, '').replace(',', '');
  const amount = parseFloat(cleaned);
  if (isNaN(amount)) return 0;
  return currencyToCents(amount);
}

// -----------------------------------------------------------------------------
// Discount Calculations
// -----------------------------------------------------------------------------

export interface DiscountCalculation {
  originalAmount: number;
  discountAmount: number;
  discountedAmount: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
}

export function calculatePercentageDiscount(
  amountInCents: number,
  percentage: number
): DiscountCalculation {
  const discountAmount = Math.round(amountInCents * (percentage / 100));
  return {
    originalAmount: amountInCents,
    discountAmount,
    discountedAmount: amountInCents - discountAmount,
    discountType: 'percentage',
    discountValue: percentage,
  };
}

export function calculateFixedDiscount(
  amountInCents: number,
  fixedAmountInCents: number
): DiscountCalculation {
  const discountAmount = Math.min(fixedAmountInCents, amountInCents);
  return {
    originalAmount: amountInCents,
    discountAmount,
    discountedAmount: amountInCents - discountAmount,
    discountType: 'fixed',
    discountValue: fixedAmountInCents,
  };
}

export function applyDiscount(
  amountInCents: number,
  discount: { type: 'percentage' | 'fixed'; value: number }
): number {
  if (discount.type === 'percentage') {
    return amountInCents - Math.round(amountInCents * (discount.value / 100));
  }
  return amountInCents - Math.min(discount.value, amountInCents);
}

// -----------------------------------------------------------------------------
// Delivery Fee Calculations
// -----------------------------------------------------------------------------

export function calculateDeliveryFee(
  subtotalInCents: number,
  freeDeliveryThresholdInCents = 0,
  deliveryFeeInCents = 0
): number {
  if (subtotalInCents >= freeDeliveryThresholdInCents) {
    return 0;
  }
  return deliveryFeeInCents;
}

// -----------------------------------------------------------------------------
// Order Total Calculations
// -----------------------------------------------------------------------------

export interface OrderCalculationInput {
  items: Array<{
    quantity: number;
    unitPriceInCents: number;
  }>;
  discount?: { type: 'percentage' | 'fixed'; value: number };
  freeDeliveryThresholdInCents?: number;
  deliveryFeeInCents?: number;
}

export function calculateOrderTotal(input: OrderCalculationInput): PriceBreakdown {
  const {
    items,
    discount,
    freeDeliveryThresholdInCents = 0,
    deliveryFeeInCents = 0,
  } = input;

  // Calculate subtotal
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPriceInCents,
    0
  );

  // Apply discount
  let discountedSubtotal = subtotal;
  let discountAmount = 0;
  if (discount) {
    discountAmount = discount.type === 'percentage'
      ? Math.round(subtotal * (discount.value / 100))
      : Math.min(discount.value, subtotal);
    discountedSubtotal = subtotal - discountAmount;
  }

  // Calculate delivery fee
  const deliveryFee = calculateDeliveryFee(
    discountedSubtotal,
    freeDeliveryThresholdInCents,
    deliveryFeeInCents
  );

  const total = discountedSubtotal + deliveryFee;

  return {
    subtotal,
    discount: discountAmount,
    deliveryFee,
    total,
  };
}

// -----------------------------------------------------------------------------
// Currency Conversion (placeholder for future use)
// -----------------------------------------------------------------------------

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  timestamp: string;
}

const EXCHANGE_RATES: Record<string, ExchangeRate> = {
  'PHP-USD': { from: 'PHP', to: 'USD', rate: 0.018, timestamp: new Date().toISOString() },
  'USD-PHP': { from: 'USD', to: 'PHP', rate: 55.5, timestamp: new Date().toISOString() },
};

export function convertCurrency(
  amountInCents: number,
  fromCurrency: string,
  toCurrency: string
): number {
  if (fromCurrency === toCurrency) return amountInCents;

  const key = `${fromCurrency}-${toCurrency}`;
  const rate = EXCHANGE_RATES[key]?.rate;

  if (!rate) {
    console.warn(`No exchange rate found for ${fromCurrency} to ${toCurrency}`);
    return amountInCents;
  }

  return Math.round(centsToCurrency(amountInCents) * rate * 100);
}

export function getExchangeRate(from: string, to: string): ExchangeRate | null {
  return EXCHANGE_RATES[`${from}-${to}`] || null;
}

export function setExchangeRate(rate: ExchangeRate): void {
  EXCHANGE_RATES[`${rate.from}-${rate.to}`] = rate;
}

// -----------------------------------------------------------------------------
// Price Formatting Helpers
// -----------------------------------------------------------------------------

export function formatPrice(amountInCents: number): string {
  return formatCurrency(amountInCents);
}

export function formatPriceRange(minInCents: number, maxInCents: number): string {
  if (minInCents === maxInCents) return formatCurrency(minInCents);
  return `${formatCurrency(minInCents)} - ${formatCurrency(maxInCents)}`;
}

export function formatUnitPrice(priceInCents: number, unit = 'pc'): string {
  return `${formatCurrency(priceInCents)}/${unit}`;
}

// -----------------------------------------------------------------------------
// Rounding Helpers
// -----------------------------------------------------------------------------

export function roundToNearest(amount: number, nearest: number): number {
  return Math.round(amount / nearest) * nearest;
}

export function roundUp(amount: number, nearest: number): number {
  return Math.ceil(amount / nearest) * nearest;
}

export function roundDown(amount: number, nearest: number): number {
  return Math.floor(amount / nearest) * nearest;
}

export function roundToCents(amount: number): number {
  return Math.round(amount);
}

// -----------------------------------------------------------------------------
// Comparison Helpers
// -----------------------------------------------------------------------------

export function isPriceInRange(
  priceInCents: number,
  minInCents: number,
  maxInCents: number
): boolean {
  return priceInCents >= minInCents && priceInCents <= maxInCents;
}

export function comparePrices(aInCents: number, bInCents: number): number {
  return aInCents - bInCents;
}

export function getMinPrice(pricesInCents: number[]): number {
  return Math.min(...pricesInCents);
}

export function getMaxPrice(pricesInCents: number[]): number {
  return Math.max(...pricesInCents);
}

export function getAveragePrice(pricesInCents: number[]): number {
  if (pricesInCents.length === 0) return 0;
  return Math.round(pricesInCents.reduce((a, b) => a + b, 0) / pricesInCents.length);
}

// -----------------------------------------------------------------------------
// Installment Calculations
// -----------------------------------------------------------------------------

export interface InstallmentPlan {
  months: number;
  monthlyPaymentInCents: number;
  totalPaymentInCents: number;
  interestRate: number;
}

export function calculateInstallments(
  totalInCents: number,
  months: number,
  interestRate = 0
): InstallmentPlan {
  if (months <= 0) {
    return { months: 1, monthlyPaymentInCents: totalInCents, totalPaymentInCents: totalInCents, interestRate: 0 };
  }

  const monthlyRate = interestRate / 12 / 100;
  let monthlyPaymentInCents: number;

  if (monthlyRate === 0) {
    monthlyPaymentInCents = Math.ceil(totalInCents / months);
  } else {
    // Amortizing loan formula
    const factor = monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1);
    monthlyPaymentInCents = Math.ceil(totalInCents * factor);
  }

  const totalPaymentInCents = monthlyPaymentInCents * months;

  return {
    months,
    monthlyPaymentInCents,
    totalPaymentInCents,
    interestRate,
  };
}

// -----------------------------------------------------------------------------
// Currency Utilities Export
// -----------------------------------------------------------------------------

export const currencyUtils = {
  centsToCurrency,
  currencyToCents,
  formatMoney,
  formatCurrency,
  formatCurrencyCompact,
  parseCurrency,
  calculatePercentageDiscount,
  calculateFixedDiscount,
  applyDiscount,
  calculateDeliveryFee,
  calculateOrderTotal,
  convertCurrency,
  getExchangeRate,
  setExchangeRate,
  formatPrice,
  formatPriceRange,
  formatUnitPrice,
  roundToNearest,
  roundUp,
  roundDown,
  roundToCents,
  isPriceInRange,
  comparePrices,
  getMinPrice,
  getMaxPrice,
  getAveragePrice,
  calculateInstallments,
};

export default currencyUtils;