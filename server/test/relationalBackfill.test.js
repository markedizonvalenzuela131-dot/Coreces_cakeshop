import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapLegacyCustomRequest,
  mapLegacyInventoryItem,
  mapLegacyOrder,
  mapLegacyPayment,
  mapLegacyPickupSchedule,
  mapLegacyPromotion,
} from '../src/db/relationalBackfill.js';

const userIds = new Set(['cust-1']);
const scheduleIds = new Set(['pickup-1']);
const productIds = new Set(['prod-1']);

test('maps a pickup schedule using the legacy API record shape', () => {
  const schedule = mapLegacyPickupSchedule({
    record_id: 'pickup-1',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      pickupScheduleId: 'pickup-1',
      preferredDate: '2026-12-20',
      preferredTime: '10:00-11:00',
      availabilityFlag: true,
      notes: '',
      maxOrders: 5,
      currentOrders: 1,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  });

  assert.equal(schedule.pickupScheduleId, 'pickup-1');
  assert.equal(schedule.currentOrders, 1);
  assert.equal(schedule.createdAt, '2026-11-30 10:00:00.000');
});

test('maps order item snapshots and status history for relational tables', () => {
  const order = mapLegacyOrder({
    record_id: 'order-1',
    owner_id: 'cust-1',
    record_data: {
      orderId: 'order-1',
      customerId: 'cust-1',
      orderDate: '2026-12-01T11:00:00.000Z',
      statusName: 'Pending',
      subtotal: 100,
      discountAmount: 10,
      totalAmount: 90,
      pickupSchedule: { pickupScheduleId: 'pickup-1' },
      items: [{
        productId: 'prod-1',
        productName: 'Chocolate Cake',
        quantity: 2,
        unitPriceAtOrder: 50,
        lineTotal: 100,
      }],
      statusHistory: [{ status: 'Pending', date: '2026-12-01T11:00:00.000Z', note: 'Order received' }],
    },
  }, { userIds, scheduleIds, productIds });

  assert.equal(order.customerId, 'cust-1');
  assert.equal(order.pickupScheduleId, 'pickup-1');
  assert.equal(order.totalAmount, '90.00');
  assert.equal(order.items[0].productId, 'prod-1');
  assert.equal(order.history[0].statusName, 'Pending');
});

test('rejects orders whose customer has no matching user row', () => {
  assert.throws(() => mapLegacyOrder({
    record_id: 'order-2',
    owner_id: 'missing-user',
    record_data: {
      orderId: 'order-2',
      orderDate: '2026-12-01T11:00:00.000Z',
      totalAmount: 10,
      items: [{ productId: 'prod-1', productName: 'Cake', quantity: 1, unitPriceAtOrder: 10 }],
    },
  }, { userIds, scheduleIds, productIds }), /existing customer/);
});

test('maps payment only when its order exists in the relational backfill set', () => {
  const payment = mapLegacyPayment({
    record_id: 'payment-1',
    owner_id: 'cust-1',
    record_data: {
      paymentId: 'payment-1',
      orderId: 'order-1',
      orderNumber: 'order-1',
      amount: 90,
      currency: 'PHP',
      method: 'Cash on Pickup',
      status: 'Pending',
      createdAt: '2026-12-01T11:00:00.000Z',
      updatedAt: '2026-12-01T11:00:00.000Z',
    },
  }, { orderIds: new Set(['order-1']), userIds });

  assert.equal(payment.orderId, 'order-1');
  assert.equal(payment.amount, '90.00');
  assert.equal(payment.customerId, 'cust-1');
});

test('maps inventory balance to an opening-ledger source without duplicating balance columns', () => {
  const item = mapLegacyInventoryItem({
    record_id: 'inv-1',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      inventoryId: 'inv-1',
      productId: 'INV-PRODUCT-1',
      productName: 'Vanilla Extract',
      categoryName: 'Ingredients',
      currentStock: 15,
      reservedStock: 2,
      reorderLevel: 3,
      maxStockLevel: 20,
      unitCost: 4.5,
      status: 'in_stock',
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  });

  assert.equal(item.currentStock, 15);
  assert.equal(item.reservedStock, 2);
  assert.equal(item.unitCost, '4.50');
  assert.equal(item.isDiscontinued, false);
});

test('maps promotion rules and reconciles usage count from legacy orders', () => {
  const promotion = mapLegacyPromotion({
    record_id: 'promo-1',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      promotionId: 'promo-1',
      code: 'cake10',
      name: 'Ten percent',
      description: '',
      type: 'percentage',
      value: 10,
      minOrderAmount: 50,
      usageLimit: 20,
      usageCount: 1,
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2027-01-01T00:00:00.000Z',
      status: 'active',
      applicableCategories: ['cat-1'],
      applicableProducts: ['prod-1'],
      customerSegments: ['all'],
      isStackable: false,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  }, {
    categoryIds: new Set(['cat-1']),
    productIds,
    usageByCode: new Map([['CAKE10', 3]]),
  });

  assert.equal(promotion.code, 'CAKE10');
  assert.equal(promotion.usageCount, 3);
  assert.deepEqual(promotion.applicableCategories, ['cat-1']);
  assert.deepEqual(promotion.applicableProducts, ['prod-1']);
});

test('rejects promotion rules that reference missing catalog rows', () => {
  assert.throws(() => mapLegacyPromotion({
    record_id: 'promo-2',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      promotionId: 'promo-2',
      code: 'missing-category',
      name: 'Promotion',
      description: '',
      type: 'fixed',
      value: 10,
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2027-01-01T00:00:00.000Z',
      status: 'active',
      applicableCategories: ['missing-category'],
      applicableProducts: [],
      customerSegments: ['all'],
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  }, { categoryIds: new Set(), productIds }), /category that does not exist/);
});

test('maps custom-request children while enforcing an existing customer reference', () => {
  const request = mapLegacyCustomRequest({
    record_id: 'request-1',
    owner_id: 'cust-1',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      requestId: 'request-1',
      customerId: 'cust-1',
      customerName: 'Customer One',
      customerEmail: 'customer@example.com',
      customerPhone: '+639123456789',
      occasion: 'Birthday',
      description: 'Vanilla cake',
      preferredDate: '2026-12-20',
      budgetMin: 1000,
      budgetMax: 1500,
      flavorPreferences: ['Vanilla'],
      designReferences: ['https://example.test/design.png'],
      status: 'submitted',
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  }, { userIds });

  assert.equal(request.requestId, 'request-1');
  assert.deepEqual(request.flavorPreferences, ['Vanilla']);
  assert.deepEqual(request.designReferences, ['https://example.test/design.png']);
});

test('fills missing custom-request contact snapshots from the linked user profile', () => {
  const request = mapLegacyCustomRequest({
    record_id: 'request-2',
    owner_id: 'cust-1',
    updated_at: new Date('2026-12-01T10:00:00.000Z'),
    record_data: {
      requestId: 'request-2',
      customerId: 'cust-1',
      occasion: 'Birthday',
      description: 'Vanilla cake',
      preferredDate: '2026-12-20',
    },
  }, {
    userIds,
    usersById: new Map([['cust-1', {
      first_name: 'Customer',
      last_name: 'One',
      email: 'customer@example.com',
      contact_number: '+639123456789',
    }]]),
  });

  assert.equal(request.customerName, 'Customer One');
  assert.equal(request.customerEmail, 'customer@example.com');
  assert.equal(request.customerPhone, '+639123456789');
});
