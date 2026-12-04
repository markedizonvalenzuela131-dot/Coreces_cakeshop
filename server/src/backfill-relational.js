import 'dotenv/config';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pool } from './db.js';
import {
  mapLegacyOrder,
  mapLegacyPayment,
  mapLegacyCustomRequest,
  mapLegacyInventoryItem,
  mapLegacyPromotion,
  mapLegacyPickupSchedule,
  parseRecordData,
} from './db/relationalBackfill.js';

function dateOnly(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function reportError(errors, collection, error) {
  errors.push(`${collection}: ${error.message}`);
}

async function assertBackfillSchemaReady(connection) {
  const requiredTables = [
    'pickup_schedules', 'orders', 'order_items', 'order_status_history', 'payments',
    'inventory_items', 'inventory_movements', 'promotions', 'promotion_category_rules',
    'promotion_product_rules', 'promotion_customer_segments', 'custom_requests',
    'custom_request_flavors', 'custom_request_design_references',
    'custom_request_status_history', 'customer_addresses',
  ];
  const [tableRows] = await connection.execute(
    `SELECT TABLE_NAME FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN (${requiredTables.map(() => '?').join(', ')})`,
    requiredTables
  );
  const existingTables = new Set(tableRows.map(row => row.TABLE_NAME));
  const missingTables = requiredTables.filter(name => !existingTables.has(name));
  if (missingTables.length) {
    throw new Error(`Apply the schema migrations before backfill; missing tables: ${missingTables.join(', ')}.`);
  }

  const [migrationTable] = await connection.execute(
    `SELECT TABLE_NAME FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schema_migrations'`
  );
  if (!migrationTable.length) throw new Error('Apply migrations using the project migration runner before backfill.');
  const [applied] = await connection.execute(
    `SELECT migration_name FROM schema_migrations
     WHERE success = TRUE AND migration_name IN (?, ?, ?)`,
    ['002_relational_orders', '003_relational_domain_tables', '004_inventory_archive']
  );
  const appliedNames = new Set(applied.map(row => row.migration_name));
  const missingMigrations = ['002_relational_orders', '003_relational_domain_tables', '004_inventory_archive']
    .filter(name => !appliedNames.has(name));
  if (missingMigrations.length) {
    throw new Error(`Apply migrations using the project runner before backfill; missing: ${missingMigrations.join(', ')}.`);
  }
}

async function loadBackfillPlan(connection) {
  await assertBackfillSchemaReady(connection);
  const [records] = await connection.execute(
    `SELECT collection_name, record_id, owner_id, record_data, updated_at
     FROM app_records
     WHERE collection_name IN (?, ?, ?, ?, ?, ?)
     ORDER BY collection_name, record_id`,
    ['pickupSchedules', 'orders', 'payments', 'inventory', 'promotions', 'customRequests']
  );
  const [users] = await connection.query(
    'SELECT user_id, first_name, last_name, email, contact_number FROM users'
  );
  const [products] = await connection.query('SELECT product_id FROM cake_products');
  const [categories] = await connection.query('SELECT category_id FROM cake_categories');
  const [existingSchedules] = await connection.query(
    'SELECT pickup_schedule_id, preferred_date, preferred_time FROM pickup_schedules'
  );
  const [existingOrders] = await connection.query('SELECT order_id, promotion_id FROM orders');
  const [existingPayments] = await connection.query('SELECT payment_id FROM payments');
  const [existingInventory] = await connection.query('SELECT inventory_id FROM inventory_items');
  const [existingPromotions] = await connection.query('SELECT promotion_id, code FROM promotions');
  const [existingRequests] = await connection.query('SELECT request_id FROM custom_requests');

  const userIds = new Set(users.map(row => String(row.user_id)));
  const usersById = new Map(users.map(row => [String(row.user_id), row]));
  const productIds = new Set(products.map(row => String(row.product_id)));
  const categoryIds = new Set(categories.map(row => String(row.category_id)));
  const existingScheduleById = new Map(existingSchedules.map(row => [
    String(row.pickup_schedule_id),
    { date: dateOnly(row.preferred_date), time: row.preferred_time },
  ]));
  const existingScheduleSlots = new Map(existingSchedules.map(row => [
    `${dateOnly(row.preferred_date)}|${row.preferred_time}`,
    String(row.pickup_schedule_id),
  ]));
  const existingOrderIds = new Set(existingOrders.map(row => String(row.order_id)));
  const existingPromotionByOrder = new Map(existingOrders.map(row => [
    String(row.order_id),
    row.promotion_id == null ? null : String(row.promotion_id),
  ]));
  const existingPaymentIds = new Set(existingPayments.map(row => String(row.payment_id)));
  const existingInventoryIds = new Set(existingInventory.map(row => String(row.inventory_id)));
  const existingPromotionIds = new Set(existingPromotions.map(row => String(row.promotion_id)));
  const existingRequestIds = new Set(existingRequests.map(row => String(row.request_id)));
  const errors = [];
  const scheduleRows = records.filter(row => row.collection_name === 'pickupSchedules' && row.owner_id == null);
  const orderRows = records.filter(row => row.collection_name === 'orders');
  const paymentRows = records.filter(row => row.collection_name === 'payments');
  const inventoryRows = records.filter(row => row.collection_name === 'inventory');
  const promotionRows = records.filter(row => row.collection_name === 'promotions');
  const requestRows = records.filter(row => row.collection_name === 'customRequests');

  const usageByCode = new Map();
  for (const row of orderRows) {
    try {
      const order = parseRecordData(row.record_data);
      const code = typeof order.promoCode === 'string' ? order.promoCode.trim().toUpperCase() : '';
      if (code) usageByCode.set(code, (usageByCode.get(code) || 0) + 1);
    } catch (error) {
      reportError(errors, 'orders', error);
    }
  }

  const schedules = [];
  const scheduleIds = new Set(existingScheduleById.keys());
  const plannedScheduleSlots = new Map();
  for (const row of scheduleRows) {
    try {
      const schedule = mapLegacyPickupSchedule(row);
      const slot = `${schedule.preferredDate}|${schedule.preferredTime}`;
      const existingId = existingScheduleSlots.get(slot);
      const plannedId = plannedScheduleSlots.get(slot);
      if ((existingId && existingId !== schedule.pickupScheduleId) ||
          (plannedId && plannedId !== schedule.pickupScheduleId)) {
        throw new Error('Pickup date/time conflicts with another schedule.');
      }
      const existing = existingScheduleById.get(schedule.pickupScheduleId);
      if (existing && (existing.date !== schedule.preferredDate || existing.time !== schedule.preferredTime)) {
        throw new Error('Existing relational schedule differs from the legacy record.');
      }
      scheduleIds.add(schedule.pickupScheduleId);
      plannedScheduleSlots.set(slot, schedule.pickupScheduleId);
      if (!existing) schedules.push(schedule);
    } catch (error) {
      reportError(errors, 'pickupSchedules', error);
    }
  }

  const inventory = [];
  const seenInventoryIds = new Set(existingInventoryIds);
  for (const row of inventoryRows) {
    try {
      if (row.owner_id != null) throw new Error('Inventory records must be globally owned, not customer-owned.');
      const item = mapLegacyInventoryItem(row);
      if (seenInventoryIds.has(item.inventoryId)) continue;
      seenInventoryIds.add(item.inventoryId);
      inventory.push(item);
    } catch (error) {
      reportError(errors, 'inventory', error);
    }
  }

  const promotions = [];
  const seenPromotionIds = new Set(existingPromotionIds);
  const promotionIdByCode = new Map(existingPromotions.map(row => [
    String(row.code).trim().toUpperCase(),
    String(row.promotion_id),
  ]));
  const plannedPromotionCodes = new Map();
  for (const row of promotionRows) {
    try {
      if (row.owner_id != null) throw new Error('Promotion records must be globally owned, not customer-owned.');
      const promotion = mapLegacyPromotion(row, { categoryIds, productIds, usageByCode });
      if (seenPromotionIds.has(promotion.promotionId)) continue;
      const existingCodeId = promotionIdByCode.get(promotion.code);
      const plannedCodeId = plannedPromotionCodes.get(promotion.code);
      if ((existingCodeId && existingCodeId !== promotion.promotionId) ||
          (plannedCodeId && plannedCodeId !== promotion.promotionId)) {
        throw new Error(`Promotion code "${promotion.code}" is assigned to multiple IDs.`);
      }
      seenPromotionIds.add(promotion.promotionId);
      plannedPromotionCodes.set(promotion.code, promotion.promotionId);
      promotionIdByCode.set(promotion.code, promotion.promotionId);
      promotions.push(promotion);
    } catch (error) {
      reportError(errors, 'promotions', error);
    }
  }

  const customRequests = [];
  const seenRequestIds = new Set(existingRequestIds);
  for (const row of requestRows) {
    try {
      const request = mapLegacyCustomRequest(row, { userIds, usersById });
      if (seenRequestIds.has(request.requestId)) continue;
      seenRequestIds.add(request.requestId);
      customRequests.push(request);
    } catch (error) {
      reportError(errors, 'customRequests', error);
    }
  }

  const orderIds = new Set(existingOrderIds);
  const orders = [];
  const orderPromotionLinks = [];
  const items = [];
  const history = [];
  const mappedOrderIds = new Set();
  for (const row of orderRows) {
    try {
      const order = mapLegacyOrder(row, { userIds, scheduleIds, productIds });
      if (mappedOrderIds.has(order.orderId)) throw new Error('Duplicate normalized order ID.');
      mappedOrderIds.add(order.orderId);
      order.promotionId = order.promoCode
        ? promotionIdByCode.get(order.promoCode.trim().toUpperCase()) || null
        : null;
      const currentPromotionId = existingPromotionByOrder.get(order.orderId);
      if (currentPromotionId && order.promotionId && currentPromotionId !== order.promotionId) {
        throw new Error('Existing order promotion link conflicts with the legacy promotion code.');
      }
      if (existingOrderIds.has(order.orderId) && !currentPromotionId && order.promotionId) {
        orderPromotionLinks.push({ orderId: order.orderId, promotionId: order.promotionId });
      }
      orderIds.add(order.orderId);
      if (!existingOrderIds.has(order.orderId)) {
        orders.push(order);
        items.push(...order.items);
        history.push(...order.history);
      }
    } catch (error) {
      reportError(errors, 'orders', error);
    }
  }

  const payments = [];
  const mappedPaymentIds = new Set();
  for (const row of paymentRows) {
    try {
      const payment = mapLegacyPayment(row, { orderIds, userIds });
      if (mappedPaymentIds.has(payment.paymentId)) throw new Error('Duplicate normalized payment ID.');
      mappedPaymentIds.add(payment.paymentId);
      if (!existingPaymentIds.has(payment.paymentId)) payments.push(payment);
    } catch (error) {
      reportError(errors, 'payments', error);
    }
  }

  return {
    schedules, inventory, promotions, customRequests, orders, items, history,
    payments, orderPromotionLinks, errors,
  };
}

async function applyBackfill(connection, plan) {
  for (const item of plan.inventory) {
    await connection.execute(
      `INSERT INTO inventory_items
       (inventory_id, product_reference, item_name, category_name, reserved_stock, reorder_level,
        max_stock_level, unit_cost, is_discontinued, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.inventoryId, item.productReference, item.itemName, item.categoryName,
        item.reservedStock, item.reorderLevel, item.maxStockLevel, item.unitCost,
        item.isDiscontinued, item.createdAt, item.updatedAt,
      ]
    );
    if (item.currentStock > 0) {
      const digest = createHash('sha256').update(item.inventoryId).digest('hex').slice(0, 48);
      await connection.execute(
        `INSERT INTO inventory_movements
         (movement_id, inventory_id, quantity_delta, movement_type, reason, created_at)
         VALUES (?, ?, ?, 'opening_balance', ?, ?)`,
        [`opening-${digest}`, item.inventoryId, item.currentStock, 'Opening balance backfilled from legacy inventory', item.createdAt]
      );
    }
  }

  for (const promotion of plan.promotions) {
    await connection.execute(
      `INSERT INTO promotions
       (promotion_id, code, name, description, promotion_type, promotion_value, min_order_amount,
        max_discount_amount, usage_limit, usage_count, starts_at, ends_at, status, is_stackable,
        created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        promotion.promotionId, promotion.code, promotion.name, promotion.description,
        promotion.type, promotion.value, promotion.minOrderAmount, promotion.maxDiscountAmount,
        promotion.usageLimit, promotion.usageCount, promotion.startsAt, promotion.endsAt,
        promotion.status, promotion.isStackable, promotion.createdAt, promotion.updatedAt,
      ]
    );
    for (const categoryId of promotion.applicableCategories) {
      await connection.execute(
        'INSERT INTO promotion_category_rules (promotion_id, category_id) VALUES (?, ?)',
        [promotion.promotionId, categoryId]
      );
    }
    for (const productId of promotion.applicableProducts) {
      await connection.execute(
        'INSERT INTO promotion_product_rules (promotion_id, product_id) VALUES (?, ?)',
        [promotion.promotionId, productId]
      );
    }
    for (const customerSegment of promotion.customerSegments) {
      await connection.execute(
        'INSERT INTO promotion_customer_segments (promotion_id, customer_segment) VALUES (?, ?)',
        [promotion.promotionId, customerSegment]
      );
    }
  }

  for (const request of plan.customRequests) {
    await connection.execute(
      `INSERT INTO custom_requests
       (request_id, customer_id, customer_name, customer_email, customer_phone, occasion,
        description, preferred_date, budget_min, budget_max, status, quoted_price, admin_notes,
        created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        request.requestId, request.customerId, request.customerName, request.customerEmail,
        request.customerPhone, request.occasion, request.description, request.preferredDate,
        request.budgetMin, request.budgetMax, request.status, request.quotedPrice,
        request.adminNotes, request.createdAt, request.updatedAt,
      ]
    );
    for (const [index, flavor] of request.flavorPreferences.entries()) {
      await connection.execute(
        'INSERT INTO custom_request_flavors (request_id, ordinal_position, flavor) VALUES (?, ?, ?)',
        [request.requestId, index + 1, flavor]
      );
    }
    for (const [index, reference] of request.designReferences.entries()) {
      await connection.execute(
        `INSERT INTO custom_request_design_references (request_id, ordinal_position, reference_value)
         VALUES (?, ?, ?)`,
        [request.requestId, index + 1, reference]
      );
    }
    await connection.execute(
      `INSERT INTO custom_request_status_history (request_id, status, changed_by, note, changed_at)
       VALUES (?, ?, NULL, ?, ?)`,
      [request.requestId, request.status, 'Current status backfilled from legacy record', request.updatedAt]
    );
  }

  for (const schedule of plan.schedules) {
    await connection.execute(
      `INSERT INTO pickup_schedules
       (pickup_schedule_id, preferred_date, preferred_time, availability_flag, notes,
        max_orders, current_orders, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        schedule.pickupScheduleId,
        schedule.preferredDate,
        schedule.preferredTime,
        schedule.availabilityFlag,
        schedule.notes,
        schedule.maxOrders,
        schedule.currentOrders,
        schedule.createdAt,
        schedule.updatedAt,
      ]
    );
  }

  for (const order of plan.orders) {
    await connection.execute(
      `INSERT INTO orders
       (order_id, customer_id, promotion_id, pickup_schedule_id, order_date, status_name, payment_method,
        payment_status, subtotal, discount_amount, total_amount, promo_code, customer_name,
        customer_email, customer_phone, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.orderId,
        order.customerId,
        order.promotionId,
        order.pickupScheduleId,
        order.orderDate,
        order.statusName,
        order.paymentMethod,
        order.paymentStatus,
        order.subtotal,
        order.discountAmount,
        order.totalAmount,
        order.promoCode,
        order.customerName,
        order.customerEmail,
        order.customerPhone,
        order.remarks,
      ]
    );
  }

  for (const link of plan.orderPromotionLinks) {
    await connection.execute(
      'UPDATE orders SET promotion_id = ? WHERE order_id = ? AND promotion_id IS NULL',
      [link.promotionId, link.orderId]
    );
  }

  for (const item of plan.items) {
    await connection.execute(
      `INSERT INTO order_items
       (order_item_id, order_id, product_id, product_name_snapshot, image_reference_snapshot,
        quantity, unit_price_at_order, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.orderItemId,
        item.orderId,
        item.productId,
        item.productName,
        item.imageReference,
        item.quantity,
        item.unitPriceAtOrder,
        item.lineTotal,
      ]
    );
  }

  for (const entry of plan.history) {
    await connection.execute(
      `INSERT INTO order_status_history
       (history_id, order_id, status_name, changed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      [entry.historyId, entry.orderId, entry.statusName, entry.changedAt, entry.note]
    );
  }

  for (const payment of plan.payments) {
    await connection.execute(
      `INSERT INTO payments
       (payment_id, order_id, customer_id, order_number, customer_name, amount, currency, method,
        status, transaction_id, paid_at, refunded_amount, refunded_at, refund_reason,
        created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payment.paymentId,
        payment.orderId,
        payment.customerId,
        payment.orderNumber,
        payment.customerName,
        payment.amount,
        payment.currency,
        payment.method,
        payment.status,
        payment.transactionId,
        payment.paidAt,
        payment.refundedAmount,
        payment.refundedAt,
        payment.refundReason,
        payment.createdAt,
        payment.updatedAt,
      ]
    );
  }
}

export async function backfillRelationalData({ apply = false } = {}) {
  const connection = await pool.getConnection();
  try {
    const plan = await loadBackfillPlan(connection);
    console.log(JSON.stringify({
      mode: apply ? 'apply' : 'dry-run',
      schedules: plan.schedules.length,
      orders: plan.orders.length,
      orderItems: plan.items.length,
      orderStatusHistory: plan.history.length,
      payments: plan.payments.length,
      orderPromotionLinks: plan.orderPromotionLinks.length,
      inventoryItems: plan.inventory.length,
      inventoryOpeningBalances: plan.inventory.filter(item => item.currentStock > 0).length,
      promotions: plan.promotions.length,
      customRequests: plan.customRequests.length,
      customerAddresses: 'browser-only; imported by the customer profile after the migration',
      invalidRecords: plan.errors.length,
    }, null, 2));
    if (plan.errors.length) {
      console.error('Backfill stopped: resolve invalid or conflicting legacy records before applying.');
      for (const error of plan.errors.slice(0, 20)) console.error(`- ${error}`);
      if (plan.errors.length > 20) console.error(`- ...and ${plan.errors.length - 20} more`);
      process.exitCode = 1;
      return;
    }
    if (!apply) {
      console.log('Dry run only. No rows were written. Use --apply only after a verified backup.');
      return;
    }

    await connection.beginTransaction();
    try {
      await applyBackfill(connection, plan);
      await connection.commit();
      console.log('Relational backfill completed. Legacy app_records were retained.');
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  backfillRelationalData({ apply: process.argv.includes('--apply') }).catch(error => {
    console.error('Relational backfill failed:', error.message);
    process.exitCode = 1;
  });
}
