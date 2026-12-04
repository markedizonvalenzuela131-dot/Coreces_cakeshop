import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderPromotionDiscount } from '../src/services/promotionService.js';

test('preserves the existing BOGO interpretation when promotion value is zero', () => {
  assert.equal(calculateOrderPromotionDiscount({ type: 'bogo', value: 0 }, 100), 50);
});

test('caps fixed discounts at the order subtotal', () => {
  assert.equal(calculateOrderPromotionDiscount({ type: 'fixed', value: 150 }, 100), 100);
});

test('applies a configured maximum to percentage discounts', () => {
  assert.equal(
    calculateOrderPromotionDiscount({ type: 'percentage', value: 25, maxDiscountAmount: 20 }, 100),
    20
  );
});
