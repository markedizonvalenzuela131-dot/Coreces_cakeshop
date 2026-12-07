import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRelationalOrder,
  listRelationalCollection,
  listRelationalOrders,
  replaceCustomerAddresses,
  replaceRelationalCollection,
} from '../src/repositories/relationalDomainRepository.js';

test('projects inventory balances from ledger movements into the existing UI shape', async () => {
  const executor = {
    async execute(sql) {
      assert.match(sql, /inventory_movements/);
      return [[{
        inventory_id: 'inv-1',
        product_reference: 'INV-PRODUCT-1',
        item_name: 'Vanilla Extract',
        category_name: 'Ingredients',
        reserved_stock: 2,
        reorder_level: 3,
        max_stock_level: 20,
        unit_cost: 4.5,
        is_discontinued: false,
        current_stock: 15,
        last_restocked: new Date('2026-12-01T10:00:00.000Z'),
        created_at: new Date('2026-11-30T10:00:00.000Z'),
      }]];
    },
  };

  const [item] = await listRelationalCollection(executor, 'inventory', null);

  assert.deepEqual(item, {
    inventoryId: 'inv-1',
    productId: 'INV-PRODUCT-1',
    productName: 'Vanilla Extract',
    categoryName: 'Ingredients',
    currentStock: 15,
    reservedStock: 2,
    availableStock: 13,
    reorderLevel: 3,
    maxStockLevel: 20,
    unitCost: 4.5,
    lastRestocked: '2026-12-01T10:00:00.000Z',
    status: 'in_stock',
  });
});

test("lists only a customer's custom cake requests without exposing admin notes", async () => {
  const statements = [];
  const executor = {
    async execute(sql, params = []) {
      statements.push({ sql, params });
      if (sql.includes('FROM custom_requests')) return [[{
        request_id: 'CR-1',
        customer_id: 'customer-1',
        customer_name: 'Customer One',
        customer_email: 'customer@example.com',
        customer_phone: '+639123456789',
        occasion: 'Birthday',
        description: 'Vanilla cake',
        preferred_date: '2026-12-20',
        status: 'submitted',
        quoted_price: null,
        admin_notes: 'Internal note',
        created_at: new Date('2026-12-01T10:00:00.000Z'),
        updated_at: new Date('2026-12-01T10:00:00.000Z'),
      }]];
      if (sql.includes('FROM custom_request_flavors')) return [[]];
      if (sql.includes('FROM custom_request_design_references')) return [[]];
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
  };

  const requests = await listRelationalCollection(executor, 'customRequests', 'customer-1');

  assert.match(statements[0].sql, /WHERE customer_id = \?/);
  assert.deepEqual(statements[0].params, ['customer-1']);
  assert.equal(requests[0].status, 'submitted');
  assert.equal('adminNotes' in requests[0], false);
});

test('replaces inventory with movements and archives omitted items instead of deleting history', async () => {
  const statements = [];
  const executor = {
    async execute(sql, params = []) {
      statements.push({ sql, params });
      if (sql.startsWith('SELECT inventory_id FROM inventory_items WHERE is_archived')) return [[{ inventory_id: 'old-item' }]];
      if (sql.startsWith('SELECT inventory_id, reserved_stock')) return [[]];
      return [{ affectedRows: 1 }];
    },
  };

  const saved = await replaceRelationalCollection(executor, 'inventory', [{
    inventoryId: 'new-item',
    productId: 'INV-PRODUCT-2',
    productName: 'Cocoa',
    categoryName: 'Ingredients',
    currentStock: 8,
    reservedStock: 0,
    reorderLevel: 2,
    maxStockLevel: 10,
    unitCost: 5,
    status: 'in_stock',
  }], { userId: 'admin-1', role: 'admin' });

  assert.equal(saved, true);
  assert.ok(statements.some(call => call.sql.includes('INSERT INTO inventory_movements')));
  const archive = statements.find(call => call.sql.includes('SET is_archived = TRUE'));
  assert.deepEqual(archive.params, ['old-item']);
  assert.ok(statements.every(call => !call.sql.startsWith('DELETE FROM inventory_items')));
});

test('persists per-customer addresses and enforces a single default', async () => {
  const statements = [];
  const executor = {
    async execute(sql, params = []) {
      statements.push({ sql, params });
      return [[]];
    },
  };
  const addresses = [{
    id: 'address-1',
    label: 'Home',
    type: 'home',
    firstName: 'Maria',
    lastName: 'Santos',
    phone: '+639123456789',
    address: '1 Main Street',
    city: 'Manila',
    province: 'Metro Manila',
    zipCode: '1000',
    isDefault: true,
  }];

  await replaceCustomerAddresses(executor, 'customer-1', addresses);

  assert.ok(statements.some(call => call.sql.includes('UPDATE customer_addresses SET is_default = FALSE')));
  const insert = statements.find(call => call.sql.includes('INSERT INTO customer_addresses'));
  assert.equal(insert.params[1], 'customer-1');
  assert.equal(insert.params[11], true);
  await assert.rejects(
    replaceCustomerAddresses(executor, 'customer-1', [
      ...addresses,
      { ...addresses[0], id: 'address-2', isDefault: true },
    ]),
    /Only one saved address can be the default/
  );
});

test('loads paginated relational orders and their children in a bounded query batch', async () => {
  const statements = [];
  const orderRow = {
    order_id: 'order-1',
    customer_id: 'customer-1',
    customer_name: 'Customer One',
    customer_email: 'customer@example.com',
    customer_phone: '+639123456789',
    order_date: new Date('2026-12-01T10:00:00.000Z'),
    status_name: 'Pending',
    payment_method: 'Cash on Pickup',
    payment_status: 'Pending',
    subtotal: 100,
    discount_amount: 0,
    total_amount: 100,
    promo_code: null,
    pickup_schedule_id: 'pickup-1',
    preferred_date: new Date('2026-12-20T00:00:00.000Z'),
    preferred_time: '10:00-11:00',
    availability_flag: true,
    pickup_notes: '',
    max_orders: 5,
    current_orders: 1,
    pickup_created_at: new Date('2026-11-30T00:00:00.000Z'),
    pickup_updated_at: new Date('2026-12-01T00:00:00.000Z'),
    remarks: '',
  };
  const executor = {
    async execute(sql) {
      statements.push(sql);
      if (sql.startsWith('SELECT COUNT(*)')) return [[{ total: 1 }]];
      if (sql.includes('FROM orders o')) return [[orderRow]];
      if (sql.includes('FROM order_items')) return [[{
        order_id: 'order-1',
        product_id: 'product-1',
        product_name_snapshot: 'Chocolate Cake',
        image_reference_snapshot: null,
        quantity: 2,
        unit_price_at_order: 50,
        line_total: 100,
      }]];
      if (sql.includes('FROM order_status_history')) return [[{
        order_id: 'order-1',
        status_name: 'Pending',
        changed_at: new Date('2026-12-01T10:00:00.000Z'),
        note: 'Order received',
      }]];
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
  };

  const result = await listRelationalOrders(executor, {
    userId: 'customer-1',
    statusName: 'Pending',
    page: 1,
    pageSize: 10,
  });

  assert.equal(statements.length, 4);
  assert.equal(result.total, 1);
  assert.equal(result.items[0].pickupDate, '2026-12-20');
  assert.equal(result.items[0].items[0].productName, 'Chocolate Cake');
  assert.deepEqual(result.items[0].statusHistory.map(entry => entry.status), ['Pending']);
});

test('looks up an individual order without loading unrelated orders', async () => {
  const statements = [];
  const executor = {
    async execute(sql) {
      statements.push(sql);
      if (sql.includes('FROM orders o')) return [[{
        order_id: 'order-2',
        customer_id: 'customer-2',
        customer_name: 'Customer Two',
        order_date: new Date('2026-12-01T10:00:00.000Z'),
        status_name: 'Pending',
        payment_status: 'Pending',
        subtotal: 50,
        discount_amount: 0,
        total_amount: 50,
        pickup_schedule_id: null,
      }]];
      if (sql.includes('FROM order_items')) return [[]];
      if (sql.includes('FROM order_status_history')) return [[]];
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
  };

  const order = await getRelationalOrder(executor, 'order-2');

  assert.equal(order.orderId, 'order-2');
  assert.equal(order.itemCount, 0);
  assert.equal(statements.length, 3);
  assert.ok(statements.every(sql => !sql.includes('COUNT(*)')));
});
