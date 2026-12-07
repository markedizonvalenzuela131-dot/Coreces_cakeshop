import crypto from 'node:crypto';

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function toIso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toDateTime(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw badRequest('A valid date is required.');
  return date.toISOString().slice(0, 23).replace('T', ' ');
}

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 9999999999.99) {
    throw badRequest('A valid non-negative amount is required.');
  }
  return amount.toFixed(2);
}

function idFor(record) {
  return record?.inventoryId || record?.promotionId || record?.requestId ||
    record?.paymentId || record?.orderId || record?.pickupScheduleId || record?.id;
}

function normalizeSchedule(row) {
  return {
    pickupScheduleId: String(row.pickup_schedule_id),
    preferredDate: row.preferred_date instanceof Date
      ? row.preferred_date.toISOString().slice(0, 10)
      : String(row.preferred_date).slice(0, 10),
    preferredTime: row.preferred_time,
    availabilityFlag: Boolean(row.availability_flag),
    notes: row.notes || '',
    maxOrders: Number(row.max_orders),
    currentOrders: Number(row.current_orders),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function normalizePromotion(row, categories, products, segments) {
  return {
    promotionId: row.promotion_id,
    code: row.code,
    name: row.name,
    description: row.description,
    type: row.promotion_type,
    value: Number(row.promotion_value),
    minOrderAmount: Number(row.min_order_amount),
    maxDiscountAmount: row.max_discount_amount == null ? undefined : Number(row.max_discount_amount),
    usageLimit: row.usage_limit == null ? undefined : Number(row.usage_limit),
    usageCount: Number(row.usage_count),
    startDate: toIso(row.starts_at),
    endDate: toIso(row.ends_at),
    status: row.status,
    applicableCategories: categories,
    applicableProducts: products,
    customerSegments: segments.length ? segments : ['all'],
    isStackable: Boolean(row.is_stackable),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function loadPromotions(executor, where = '', args = []) {
  const [rows] = await executor.execute(`SELECT * FROM promotions ${where} ORDER BY created_at DESC`, args);
  if (!rows.length) return [];
  const ids = rows.map(row => row.promotion_id);
  const placeholders = ids.map(() => '?').join(', ');
  const [categoryRows] = await executor.execute(
    `SELECT promotion_id, category_id FROM promotion_category_rules WHERE promotion_id IN (${placeholders})`,
    ids
  );
  const [productRows] = await executor.execute(
    `SELECT promotion_id, product_id FROM promotion_product_rules WHERE promotion_id IN (${placeholders})`,
    ids
  );
  const [segmentRows] = await executor.execute(
    `SELECT promotion_id, customer_segment FROM promotion_customer_segments WHERE promotion_id IN (${placeholders})`,
    ids
  );
  const categoriesById = new Map();
  const productsById = new Map();
  const segmentsById = new Map();
  for (const row of categoryRows) categoriesById.set(row.promotion_id, [...(categoriesById.get(row.promotion_id) || []), row.category_id]);
  for (const row of productRows) productsById.set(row.promotion_id, [...(productsById.get(row.promotion_id) || []), row.product_id]);
  for (const row of segmentRows) segmentsById.set(row.promotion_id, [...(segmentsById.get(row.promotion_id) || []), row.customer_segment]);
  return rows.map(row => normalizePromotion(
    row,
    categoriesById.get(row.promotion_id) || [],
    productsById.get(row.promotion_id) || [],
    segmentsById.get(row.promotion_id) || []
  ));
}

function mapOrderRow(row, itemRows, historyRows) {
  const items = itemRows.map(item => ({
    productId: item.product_id,
    productName: item.product_name_snapshot,
    imageReference: item.image_reference_snapshot,
    quantity: Number(item.quantity),
    unitPriceAtOrder: Number(item.unit_price_at_order),
    lineTotal: Number(item.line_total),
  }));
  const schedule = row.pickup_schedule_id ? {
    pickupScheduleId: row.pickup_schedule_id,
    preferredDate: row.preferred_date instanceof Date
      ? row.preferred_date.toISOString().slice(0, 10)
      : String(row.preferred_date).slice(0, 10),
    preferredTime: row.preferred_time,
    availabilityFlag: Boolean(row.availability_flag),
    notes: row.pickup_notes || '',
    maxOrders: Number(row.max_orders),
    currentOrders: Number(row.current_orders),
    createdAt: toIso(row.pickup_created_at),
    updatedAt: toIso(row.pickup_updated_at),
  } : null;
  return {
    orderId: row.order_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email || '',
    customerPhone: row.customer_phone || '',
    orderDate: toIso(row.order_date),
    statusName: row.status_name,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    totalAmount: Number(row.total_amount),
    promoCode: row.promo_code,
    pickupDate: schedule?.preferredDate || '',
    pickupTime: schedule?.preferredTime || '',
    pickupSchedule: schedule,
    pickupScheduleId: row.pickup_schedule_id,
    remarks: row.remarks || '',
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    statusHistory: historyRows.map(entry => ({
      status: entry.status_name,
      date: toIso(entry.changed_at),
      note: entry.note,
    })),
  };
}

const orderSelect = `SELECT o.*, s.preferred_date, s.preferred_time, s.availability_flag,
            s.notes AS pickup_notes, s.max_orders, s.current_orders, s.created_at AS pickup_created_at,
            s.updated_at AS pickup_updated_at
     FROM orders o
     LEFT JOIN pickup_schedules s ON s.pickup_schedule_id = o.pickup_schedule_id`;

async function loadOrders(executor, { userId = null, statusName = null, page = null, pageSize = null } = {}) {
  const filters = [];
  const args = [];
  if (userId) {
    filters.push('o.customer_id = ?');
    args.push(userId);
  }
  if (statusName) {
    filters.push('o.status_name = ?');
    args.push(statusName);
  }
  const where = filters.length ? ` WHERE ${filters.join(' AND ')}` : '';
  let total = null;
  if (page != null && pageSize != null) {
    const [countRows] = await executor.execute(
      `SELECT COUNT(*) AS total FROM orders o${where}`,
      args
    );
    total = Number(countRows[0].total);
  }
  const pagination = page != null && pageSize != null ? ' LIMIT ? OFFSET ?' : '';
  const queryArgs = pagination
    ? [...args, pageSize, (page - 1) * pageSize]
    : args;
  const [rows] = await executor.execute(
    `${orderSelect}${where} ORDER BY o.order_date DESC${pagination}`,
    queryArgs
  );
  if (!rows.length) return { items: [], total: total ?? 0 };
  const orderIds = rows.map(row => row.order_id);
  const placeholders = orderIds.map(() => '?').join(', ');
  const [itemRows] = await executor.execute(
    `SELECT order_id, product_id, product_name_snapshot, image_reference_snapshot,
            quantity, unit_price_at_order, line_total
     FROM order_items WHERE order_id IN (${placeholders}) ORDER BY order_id, order_item_id`,
    orderIds
  );
  const [historyRows] = await executor.execute(
    `SELECT order_id, status_name, changed_at, note
     FROM order_status_history WHERE order_id IN (${placeholders})
     ORDER BY order_id, changed_at, history_id`,
    orderIds
  );
  const itemsByOrder = new Map();
  const historyByOrder = new Map();
  for (const item of itemRows) itemsByOrder.set(item.order_id, [...(itemsByOrder.get(item.order_id) || []), item]);
  for (const history of historyRows) historyByOrder.set(history.order_id, [...(historyByOrder.get(history.order_id) || []), history]);
  return {
    items: rows.map(row => mapOrderRow(
      row,
      itemsByOrder.get(row.order_id) || [],
      historyByOrder.get(row.order_id) || []
    )),
    total: total ?? rows.length,
  };
}

async function loadOrder(executor, orderId) {
  const [rows] = await executor.execute(`${orderSelect} WHERE o.order_id = ? LIMIT 1`, [orderId]);
  if (!rows[0]) return null;
  const [itemRows] = await executor.execute(
    `SELECT order_id, product_id, product_name_snapshot, image_reference_snapshot,
            quantity, unit_price_at_order, line_total
     FROM order_items WHERE order_id = ? ORDER BY order_item_id`,
    [orderId]
  );
  const [historyRows] = await executor.execute(
    `SELECT order_id, status_name, changed_at, note
     FROM order_status_history WHERE order_id = ? ORDER BY changed_at, history_id`,
    [orderId]
  );
  return mapOrderRow(rows[0], itemRows, historyRows);
}

async function loadCustomRequests(executor, userId) {
  const [rows] = userId
    ? await executor.execute('SELECT * FROM custom_requests WHERE customer_id = ? ORDER BY created_at DESC', [userId])
    : await executor.execute('SELECT * FROM custom_requests ORDER BY created_at DESC');
  if (!rows.length) return [];
  const ids = rows.map(row => row.request_id);
  const placeholders = ids.map(() => '?').join(', ');
  const [flavors] = await executor.execute(
    `SELECT request_id, flavor FROM custom_request_flavors WHERE request_id IN (${placeholders}) ORDER BY ordinal_position`,
    ids
  );
  const [references] = await executor.execute(
    `SELECT request_id, reference_value FROM custom_request_design_references WHERE request_id IN (${placeholders}) ORDER BY ordinal_position`,
    ids
  );
  const flavorsById = new Map();
  const referencesById = new Map();
  for (const row of flavors) flavorsById.set(row.request_id, [...(flavorsById.get(row.request_id) || []), row.flavor]);
  for (const row of references) referencesById.set(row.request_id, [...(referencesById.get(row.request_id) || []), row.reference_value]);
  return rows.map(row => ({
    requestId: row.request_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    occasion: row.occasion,
    description: row.description,
    preferredDate: row.preferred_date instanceof Date ? row.preferred_date.toISOString().slice(0, 10) : String(row.preferred_date).slice(0, 10),
    budgetMin: row.budget_min == null ? undefined : Number(row.budget_min),
    budgetMax: row.budget_max == null ? undefined : Number(row.budget_max),
    flavorPreferences: flavorsById.get(row.request_id) || [],
    designReferences: referencesById.get(row.request_id) || [],
    status: row.status,
    quotedPrice: row.quoted_price == null ? undefined : Number(row.quoted_price),
    ...(userId ? {} : { adminNotes: row.admin_notes || undefined }),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }));
}

async function loadInventory(executor) {
  const [rows] = await executor.execute(
    `SELECT i.*,
       COALESCE((SELECT SUM(m.quantity_delta) FROM inventory_movements m WHERE m.inventory_id = i.inventory_id), 0) AS current_stock,
       (SELECT MAX(m.created_at) FROM inventory_movements m
        WHERE m.inventory_id = i.inventory_id AND m.quantity_delta > 0) AS last_restocked
     FROM inventory_items i
     WHERE i.is_archived = FALSE
     ORDER BY i.updated_at DESC`
  );
  return rows.map(row => {
    const currentStock = Number(row.current_stock);
    const reservedStock = Number(row.reserved_stock);
    const availableStock = currentStock - reservedStock;
    return {
      inventoryId: row.inventory_id,
      productId: row.product_reference || '',
      productName: row.item_name,
      categoryName: row.category_name,
      currentStock,
      reservedStock,
      availableStock,
      reorderLevel: Number(row.reorder_level),
      maxStockLevel: Number(row.max_stock_level),
      unitCost: Number(row.unit_cost),
      lastRestocked: toIso(row.last_restocked || row.created_at),
      status: row.is_discontinued ? 'discontinued' :
        currentStock === 0 ? 'out_of_stock' :
          availableStock <= Number(row.reorder_level) ? 'low_stock' : 'in_stock',
    };
  });
}

async function loadInventoryHistory(executor) {
  const [rows] = await executor.execute(
    `SELECT m.movement_id, m.inventory_id, m.quantity_delta, m.movement_type, m.reason, m.created_at,
            i.item_name
     FROM inventory_movements m
     JOIN inventory_items i ON i.inventory_id = m.inventory_id
     ORDER BY m.created_at DESC, m.movement_id DESC`
  );
  const historyByItem = new Map();
  for (const row of [...rows].reverse()) {
    const history = historyByItem.get(row.inventory_id) || [];
    const previousStock = history.length ? history[history.length - 1].newStock : 0;
    const newStock = previousStock + Number(row.quantity_delta);
    history.push({
      id: row.movement_id,
      inventoryId: row.inventory_id,
      productName: row.item_name,
      action: row.movement_type === 'restock' || row.movement_type === 'opening_balance' ? 'Restock' : 'Stock adjustment',
      previousStock,
      newStock,
      reason: row.reason || '',
      createdAt: toIso(row.created_at),
    });
    historyByItem.set(row.inventory_id, history);
  }
  return [...historyByItem.values()].flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listRelationalCollection(executor, name, userId) {
  if (name === 'pickupSchedules') {
    const [rows] = await executor.execute('SELECT * FROM pickup_schedules ORDER BY preferred_date, preferred_time');
    return rows.map(normalizeSchedule);
  }
  if (name === 'orders') {
    const result = await loadOrders(executor, { userId });
    return result.items;
  }
  if (name === 'payments') {
    const [rows] = await executor.execute(
      `SELECT payment_id, order_id, order_number, customer_name, amount, currency, method, status,
              transaction_id, paid_at, created_at, updated_at, refunded_amount, refunded_at, refund_reason
       FROM payments ORDER BY created_at DESC`
    );
    return rows.map(row => ({
      paymentId: row.payment_id,
      orderId: row.order_id,
      orderNumber: row.order_number,
      customerName: row.customer_name,
      amount: Number(row.amount),
      currency: row.currency,
      method: row.method,
      status: row.status,
      transactionId: row.transaction_id || undefined,
      paidAt: toIso(row.paid_at) || undefined,
      createdAt: toIso(row.created_at),
      updatedAt: toIso(row.updated_at),
      refundedAmount: row.refunded_amount == null ? undefined : Number(row.refunded_amount),
      refundedAt: toIso(row.refunded_at) || undefined,
      refundReason: row.refund_reason || undefined,
    }));
  }
  if (name === 'inventory') return loadInventory(executor);
  if (name === 'inventory-history') return loadInventoryHistory(executor);
  if (name === 'promotions') return loadPromotions(executor);
  if (name === 'customRequests') return loadCustomRequests(executor, userId);
  if (name === 'customerAddresses') return listCustomerAddresses(executor, userId);
  return null;
}

async function replaceInventory(executor, items, actorId) {
  const [existingRows] = await executor.execute(
    'SELECT inventory_id FROM inventory_items WHERE is_archived = FALSE FOR UPDATE'
  );
  const submittedIds = new Set();
  for (const item of items) {
    const inventoryId = String(idFor(item) || '');
    if (!inventoryId || inventoryId.length > 100 || submittedIds.has(inventoryId)) {
      throw badRequest('Inventory item has a missing or duplicate ID.');
    }
    const currentStock = Number(item.currentStock);
    const reservedStock = Number(item.reservedStock || 0);
    const reorderLevel = Number(item.reorderLevel || 0);
    const maxStockLevel = Number(item.maxStockLevel || 0);
    if (![currentStock, reservedStock, reorderLevel, maxStockLevel].every(Number.isInteger) ||
        [currentStock, reservedStock, reorderLevel, maxStockLevel].some(value => value > 2147483647) ||
        currentStock < reservedStock || reservedStock < 0 || reorderLevel < 0 || maxStockLevel < currentStock) {
      throw badRequest(`Inventory item "${inventoryId}" has invalid stock values.`);
    }
    if (typeof item.productName !== 'string' || !item.productName.trim() || item.productName.length > 200 ||
        String(item.categoryName || '').length > 120 || String(item.productId || '').length > 100) {
      throw badRequest(`Inventory item "${inventoryId}" has invalid descriptive fields.`);
    }
    submittedIds.add(inventoryId);
    const [found] = await executor.execute(
      'SELECT inventory_id, reserved_stock FROM inventory_items WHERE inventory_id = ? FOR UPDATE',
      [inventoryId]
    );
    if (found[0]) {
      if (reservedStock !== Number(found[0].reserved_stock)) {
        throw badRequest(`Reserved stock for "${inventoryId}" cannot be changed through this collection.`);
      }
      const [balanceRows] = await executor.execute(
        'SELECT COALESCE(SUM(quantity_delta), 0) AS stock FROM inventory_movements WHERE inventory_id = ?',
        [inventoryId]
      );
      const oldStock = Number(balanceRows[0].stock);
      const difference = currentStock - oldStock;
      await executor.execute(
        `UPDATE inventory_items SET product_reference = ?, item_name = ?, category_name = ?,
          reorder_level = ?, max_stock_level = ?, unit_cost = ?, is_discontinued = ?, is_archived = FALSE
         WHERE inventory_id = ?`,
        [
          item.productId || null, item.productName.trim(), item.categoryName || '',
          reorderLevel, maxStockLevel, money(item.unitCost || 0), item.status === 'discontinued', inventoryId,
        ]
      );
      if (difference) {
        await executor.execute(
          `INSERT INTO inventory_movements
           (movement_id, inventory_id, quantity_delta, movement_type, reason, actor_user_id)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            `move-${crypto.randomUUID()}`, inventoryId, difference,
            difference > 0 ? 'restock' : 'stock_adjustment',
            'Stock synchronized from admin inventory update',
            actorId || null,
          ]
        );
      }
    } else {
      await executor.execute(
        `INSERT INTO inventory_items
         (inventory_id, product_reference, item_name, category_name, reserved_stock,
          reorder_level, max_stock_level, unit_cost, is_discontinued)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          inventoryId, item.productId || null, item.productName.trim(), item.categoryName || '',
          reservedStock, reorderLevel, maxStockLevel, money(item.unitCost || 0), item.status === 'discontinued',
        ]
      );
      if (currentStock) {
        await executor.execute(
          `INSERT INTO inventory_movements
           (movement_id, inventory_id, quantity_delta, movement_type, reason, actor_user_id)
           VALUES (?, ?, ?, 'opening_balance', ?, ?)`,
          [`move-${crypto.randomUUID()}`, inventoryId, currentStock, 'Initial stock balance', actorId || null]
        );
      }
    }
  }
  for (const row of existingRows) {
    if (!submittedIds.has(String(row.inventory_id))) {
      await executor.execute(
        'UPDATE inventory_items SET is_archived = TRUE WHERE inventory_id = ?',
        [row.inventory_id]
      );
    }
  }
}

async function savePromotion(executor, promotion) {
  const id = String(idFor(promotion) || '');
  const code = String(promotion.code || '').trim().toUpperCase();
  if (!id || id.length > 100 || !code || code.length > 100 ||
      typeof promotion.name !== 'string' || !promotion.name.trim() || promotion.name.length > 150) {
    throw badRequest('Promotion has an invalid ID, code, or name.');
  }
  const value = money(promotion.value);
  const minOrder = money(promotion.minOrderAmount || 0);
  const maxDiscount = promotion.maxDiscountAmount == null ? null : money(promotion.maxDiscountAmount);
  const usageLimit = promotion.usageLimit == null || Number(promotion.usageLimit) === 0 ? null : Number(promotion.usageLimit);
  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 0 || usageLimit > 4294967295)) {
    throw badRequest(`Promotion "${code}" has an invalid usage limit.`);
  }
  const startsAt = toDateTime(promotion.startDate);
  const endsAt = toDateTime(promotion.endDate);
  const allowedTypes = new Set(['percentage', 'fixed', 'free_pickup', 'bogo', 'bundle']);
  const allowedStatuses = new Set(['active', 'inactive', 'scheduled', 'expired']);
  const allowedSegments = new Set(['new', 'returning', 'vip', 'all']);
  const categories = promotion.applicableCategories || [];
  const products = promotion.applicableProducts || [];
  const segments = promotion.customerSegments?.length ? promotion.customerSegments : ['all'];
  if (!allowedTypes.has(promotion.type) || !allowedStatuses.has(promotion.status) ||
      typeof promotion.description !== 'string' || promotion.description.length > 65535 ||
      new Date(startsAt) > new Date(endsAt) ||
      !Array.isArray(categories) || !Array.isArray(products) || !Array.isArray(segments) ||
      segments.some(segment => !allowedSegments.has(String(segment)))) {
    throw badRequest(`Promotion "${code}" has invalid type, status, description, dates, or eligibility rules.`);
  }
  await executor.execute(
    `INSERT INTO promotions
     (promotion_id, code, name, description, promotion_type, promotion_value, min_order_amount,
      max_discount_amount, usage_limit, usage_count, starts_at, ends_at, status, is_stackable)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE code = VALUES(code), name = VALUES(name), description = VALUES(description),
       promotion_type = VALUES(promotion_type), promotion_value = VALUES(promotion_value),
       min_order_amount = VALUES(min_order_amount), max_discount_amount = VALUES(max_discount_amount),
       usage_limit = VALUES(usage_limit), starts_at = VALUES(starts_at), ends_at = VALUES(ends_at),
       status = VALUES(status), is_stackable = VALUES(is_stackable)`,
    [
      id, code, promotion.name.trim(), promotion.description, promotion.type, value, minOrder,
      maxDiscount, usageLimit, Math.max(0, Number(promotion.usageCount) || 0), startsAt, endsAt,
      promotion.status, Boolean(promotion.isStackable),
    ]
  );
  for (const [table, column, values] of [
    ['promotion_category_rules', 'category_id', categories],
    ['promotion_product_rules', 'product_id', products],
    ['promotion_customer_segments', 'customer_segment', segments],
  ]) {
    await executor.execute(`DELETE FROM ${table} WHERE promotion_id = ?`, [id]);
    for (const value of [...new Set(values.map(String))]) {
      await executor.execute(
        `INSERT INTO ${table} (promotion_id, ${column}) VALUES (?, ?)`,
        [id, value]
      );
    }
  }
}

async function replacePromotions(executor, items) {
  const submittedIds = new Set();
  for (const item of items) {
    const id = String(idFor(item) || '');
    if (!id) throw badRequest('Promotion has no ID.');
    submittedIds.add(id);
    const [existing] = await executor.execute(
      'SELECT usage_count FROM promotions WHERE promotion_id = ? FOR UPDATE',
      [id]
    );
    const promotion = existing[0] ? { ...item, usageCount: Number(existing[0].usage_count) } : item;
    await savePromotion(executor, promotion);
  }
  if (submittedIds.size) {
    const ids = [...submittedIds];
    await executor.execute(
      `DELETE FROM promotions WHERE promotion_id NOT IN (${ids.map(() => '?').join(', ')})`,
      ids
    );
  } else {
    await executor.execute('DELETE FROM promotions');
  }
}

async function saveCustomRequest(executor, request, ownerId, isAdmin) {
  const id = String(idFor(request) || '');
  if (!id || id.length > 100) throw badRequest('Custom request has an invalid ID.');
  const [existingRows] = await executor.execute(
    'SELECT * FROM custom_requests WHERE request_id = ? FOR UPDATE',
    [id]
  );
  const existing = existingRows[0];
  if (existing && !isAdmin && existing.customer_id !== ownerId) {
    const error = badRequest('You cannot modify another user’s record.');
    error.status = 403;
    throw error;
  }
  const status = isAdmin ? (request.status || existing?.status || 'submitted') : (existing?.status || 'submitted');
  const quotedPrice = isAdmin && request.quotedPrice != null ? money(request.quotedPrice) : existing?.quoted_price ?? null;
  const adminNotes = isAdmin && request.adminNotes != null ? request.adminNotes : existing?.admin_notes ?? null;
  const customerId = isAdmin ? String(existing?.customer_id || request.customerId || '') : ownerId;
  if (!customerId) throw new Error('Custom request must belong to a customer.');
  const customerName = String(request.customerName || '').trim();
  const customerEmail = String(request.customerEmail || '').trim();
  const customerPhone = String(request.customerPhone || '').trim();
  const occasion = String(request.occasion || '').trim();
  const description = String(request.description || '').trim();
  const preferredDate = String(request.preferredDate || '').slice(0, 10);
  const validStatuses = new Set(['submitted', 'quoted', 'confirmed', 'in_progress', 'ready', 'completed', 'cancelled']);
  const preferredDateValue = /^\d{4}-\d{2}-\d{2}$/.test(preferredDate)
    ? new Date(`${preferredDate}T00:00:00.000Z`)
    : null;
  const flavors = request.flavorPreferences ?? [];
  const references = request.designReferences ?? [];
  if (!customerName || customerName.length > 100 || !customerEmail || customerEmail.length > 255 ||
      !customerPhone || customerPhone.length > 30 || !occasion || occasion.length > 100 ||
      !description || !preferredDateValue || preferredDateValue.toISOString().slice(0, 10) !== preferredDate ||
      !validStatuses.has(status) || !Array.isArray(flavors) || flavors.some(value => typeof value !== 'string' || value.length > 120) ||
      !Array.isArray(references) || references.some(value => typeof value !== 'string' || value.length > 16777215)) {
    throw badRequest('Custom request is missing required or valid fields.');
  }
  const budgetMin = request.budgetMin == null ? null : money(request.budgetMin);
  const budgetMax = request.budgetMax == null ? null : money(request.budgetMax);
  if (budgetMin != null && budgetMax != null && Number(budgetMin) > Number(budgetMax)) {
    throw badRequest('Custom request minimum budget cannot exceed its maximum budget.');
  }
  const now = new Date();
  if (existing) {
    await executor.execute(
      `UPDATE custom_requests SET customer_name = ?, customer_email = ?, customer_phone = ?,
       occasion = ?, description = ?, preferred_date = ?, budget_min = ?, budget_max = ?,
       status = ?, quoted_price = ?, admin_notes = ?, updated_at = ?
       WHERE request_id = ?`,
      [
        customerName, customerEmail, customerPhone, occasion, description, preferredDate,
        budgetMin, budgetMax, status, quotedPrice, adminNotes, now, id,
      ]
    );
  } else {
    await executor.execute(
      `INSERT INTO custom_requests
       (request_id, customer_id, customer_name, customer_email, customer_phone, occasion,
        description, preferred_date, budget_min, budget_max, status, quoted_price, admin_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, customerId, customerName, customerEmail, customerPhone, occasion, description,
        preferredDate, budgetMin, budgetMax, status, quotedPrice, adminNotes,
      ]
    );
    await executor.execute(
      `INSERT INTO custom_request_status_history (request_id, status, changed_by, note)
       VALUES (?, ?, ?, ?)`,
      [id, status, ownerId || null, 'Request submitted']
    );
  }
  for (const [table, column, values] of [
    ['custom_request_flavors', 'flavor', flavors],
    ['custom_request_design_references', 'reference_value', references],
  ]) {
    await executor.execute(`DELETE FROM ${table} WHERE request_id = ?`, [id]);
    for (const [index, value] of [...new Set(values.map(String))].entries()) {
      await executor.execute(
        `INSERT INTO ${table} (request_id, ordinal_position, ${column}) VALUES (?, ?, ?)`,
        [id, index + 1, value]
      );
    }
  }
  if (existing && status !== existing.status) {
    await executor.execute(
      `INSERT INTO custom_request_status_history (request_id, status, changed_by, note)
       VALUES (?, ?, ?, ?)`,
      [id, status, ownerId || null, String(request.adminNotes || '').slice(0, 500)]
    );
  }
  const requests = await loadCustomRequests(executor, isAdmin ? null : customerId);
  return requests.find(item => item.requestId === id);
}

async function replaceCustomRequests(executor, items, userId, isAdmin) {
  for (const request of items) await saveCustomRequest(executor, request, userId, isAdmin);
  if (isAdmin) return;
  const ids = items.map(item => String(idFor(item) || '')).filter(Boolean);
  if (ids.length) {
    await executor.execute(
      `DELETE FROM custom_requests WHERE customer_id = ? AND request_id NOT IN (${ids.map(() => '?').join(', ')})`,
      [userId, ...ids]
    );
  } else {
    await executor.execute('DELETE FROM custom_requests WHERE customer_id = ?', [userId]);
  }
}

export async function replaceRelationalCollection(executor, name, items, { userId, role }) {
  if (name === 'inventory') {
    await replaceInventory(executor, items, userId);
    return true;
  }
  if (name === 'promotions' && role === 'admin') {
    await replacePromotions(executor, items);
    return true;
  }
  if (name === 'customRequests') {
    await replaceCustomRequests(executor, items, userId, role === 'admin');
    return true;
  }
  if (name === 'customerAddresses' && role === 'customer') {
    await replaceCustomerAddresses(executor, userId, items);
    return true;
  }
  if (name === 'payments' && role === 'admin') {
    await replacePayments(executor, items);
    return true;
  }
  if (name === 'orders' && role === 'admin') {
    await replaceOrders(executor, items);
    return true;
  }
  return false;
}

async function replacePayments(executor, items) {
  for (const payment of items) {
    const id = String(idFor(payment) || '');
    if (!id) throw badRequest('Payment has no ID.');
    const [rows] = await executor.execute(
      'SELECT payment_id FROM payments WHERE payment_id = ?',
      [id]
    );
    if (!rows[0]) throw badRequest('Payments are created with orders and cannot be added through this collection.');
    await executor.execute(
      `UPDATE payments SET status = ?, transaction_id = ?, paid_at = ?, refunded_amount = ?,
       refunded_at = ?, refund_reason = ?, updated_at = CURRENT_TIMESTAMP(3)
       WHERE payment_id = ?`,
      [
        payment.status, payment.transactionId || null, payment.paidAt ? toDateTime(payment.paidAt) : null,
        payment.refundedAmount == null ? null : money(payment.refundedAmount),
        payment.refundedAt ? toDateTime(payment.refundedAt) : null,
        payment.refundReason || null, id,
      ]
    );
  }
  const submittedIds = new Set(items.map(item => String(idFor(item) || '')));
  const [rows] = await executor.execute('SELECT payment_id FROM payments');
  if (rows.some(row => !submittedIds.has(String(row.payment_id)))) {
    const error = new Error('Payment records are retained for audit and cannot be deleted from this collection.');
    error.status = 409;
    throw error;
  }
}

async function replaceOrders(executor, items) {
  for (const order of items) {
    const id = String(idFor(order) || '');
    if (!id) throw badRequest('Order has no ID.');
    const [rows] = await executor.execute('SELECT order_id FROM orders WHERE order_id = ?', [id]);
    if (!rows[0]) {
      throw badRequest('Orders are created through checkout and cannot be added through this collection.');
    }
  }
}

export async function findRelationalPromotion(executor, code, { forUpdate = false, now = new Date() } = {}) {
  const [rows] = await executor.execute(
    `SELECT * FROM promotions
     WHERE code = ? AND status = 'active' AND starts_at <= ? AND ends_at >= ?
     LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
    [code, toDateTime(now), toDateTime(now)]
  );
  if (!rows[0]) return null;
  const [promotion] = await loadPromotions(executor, 'WHERE promotion_id = ?', [rows[0].promotion_id]);
  return promotion || null;
}

export async function listActiveRelationalPromotions(executor, now = new Date()) {
  return loadPromotions(
    executor,
    `WHERE status = 'active' AND starts_at <= ? AND ends_at >= ?`,
    [toDateTime(now), toDateTime(now)]
  );
}

export async function reserveRelationalPromotionUsage(executor, code, now = new Date()) {
  const promotion = await findRelationalPromotion(executor, code, { forUpdate: true, now });
  if (!promotion) return { reserved: false, reason: 'unavailable' };
  if (promotion.usageLimit && promotion.usageCount >= promotion.usageLimit) {
    return { reserved: false, reason: 'limit' };
  }
  await executor.execute(
    'UPDATE promotions SET usage_count = usage_count + 1 WHERE promotion_id = ?',
    [promotion.promotionId]
  );
  return {
    reserved: true,
    promotion: { ...promotion, usageCount: promotion.usageCount + 1 },
  };
}

export async function getRelationalOrder(executor, orderId) {
  return loadOrder(executor, orderId);
}

export async function listRelationalOrders(executor, options = {}) {
  return loadOrders(executor, options);
}

export async function insertRelationalOrder(executor, order, promotionId = null) {
  await executor.execute(
    `INSERT INTO orders
     (order_id, customer_id, promotion_id, pickup_schedule_id, order_date, status_name,
      payment_method, payment_status, subtotal, discount_amount, total_amount, promo_code,
      customer_name, customer_email, customer_phone, remarks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      order.orderId, order.customerId, promotionId, order.pickupScheduleId, toDateTime(order.orderDate),
      order.statusName, order.paymentMethod, order.paymentStatus, money(order.subtotal),
      money(order.discountAmount), money(order.totalAmount), order.promoCode,
      order.customerName, order.customerEmail || null, order.customerPhone || null,
      order.remarks || null,
    ]
  );
  for (const [index, item] of order.items.entries()) {
    await executor.execute(
      `INSERT INTO order_items
       (order_item_id, order_id, product_id, product_name_snapshot, image_reference_snapshot,
        quantity, unit_price_at_order, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${order.orderId}:${index + 1}`, order.orderId, item.productId, item.productName,
        item.imageReference || null, item.quantity, money(item.unitPriceAtOrder), money(item.lineTotal),
      ]
    );
  }
  for (const [index, entry] of order.statusHistory.entries()) {
    await executor.execute(
      `INSERT INTO order_status_history (history_id, order_id, status_name, changed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      [
        `${order.orderId}:${index + 1}`, order.orderId, entry.status,
        toDateTime(entry.date), String(entry.note || '').slice(0, 500),
      ]
    );
  }
}

export async function insertRelationalPayment(executor, payment, customerId) {
  await executor.execute(
    `INSERT INTO payments
     (payment_id, order_id, customer_id, order_number, customer_name, amount, currency,
      method, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payment.paymentId, payment.orderId, customerId, payment.orderNumber,
      payment.customerName, money(payment.amount), payment.currency, payment.method,
      payment.status, toDateTime(payment.createdAt), toDateTime(payment.updatedAt),
    ]
  );
}

export async function saveRelationalCustomRequest(executor, request, userId, isAdmin) {
  const existingRequests = await loadCustomRequests(executor);
  const current = existingRequests.find(item => item.requestId === request.requestId);
  return saveCustomRequest(executor, { ...current, ...request }, userId, isAdmin);
}

export async function listCustomerAddresses(executor, userId) {
  const [rows] = await executor.execute(
    `SELECT address_id, label, address_type, first_name, last_name, phone, street, city,
            province, zip_code, is_default
     FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at`,
    [userId]
  );
  return rows.map(row => ({
    id: row.address_id,
    label: row.label,
    type: row.address_type,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    address: row.street,
    city: row.city,
    province: row.province,
    zipCode: row.zip_code,
    isDefault: Boolean(row.is_default),
  }));
}

export async function replaceCustomerAddresses(executor, userId, addresses) {
  const ids = new Set();
  const defaults = addresses.filter(address => address.isDefault);
  if (defaults.length > 1) throw new Error('Only one saved address can be the default.');
  for (const address of addresses) {
    const id = String(address.id || '');
    if (!id || id.length > 100 || ids.has(id)) throw badRequest('Saved addresses must have unique valid IDs.');
    ids.add(id);
    if (!['home', 'work', 'other'].includes(address.type) || typeof address.isDefault !== 'boolean' ||
        !address.label || address.label.length > 60 || !address.firstName || address.firstName.length > 100 ||
        !address.lastName || address.lastName.length > 100 || !address.phone || address.phone.length > 30 ||
        !address.address || !address.city || address.city.length > 100 ||
        !address.province || address.province.length > 100 ||
        !address.zipCode || address.zipCode.length > 20) {
      throw badRequest('A saved address has invalid or missing fields.');
    }
    const [existing] = await executor.execute(
      'SELECT user_id FROM customer_addresses WHERE address_id = ?',
      [id]
    );
    if (existing[0] && existing[0].user_id !== userId) {
      const error = badRequest('You cannot modify another user’s saved address.');
      error.status = 403;
      throw error;
    }
  }
  await executor.execute('UPDATE customer_addresses SET is_default = FALSE WHERE user_id = ?', [userId]);
  for (const address of addresses) {
    await executor.execute(
      `INSERT INTO customer_addresses
       (address_id, user_id, label, address_type, first_name, last_name, phone, street, city, province, zip_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE label = VALUES(label), address_type = VALUES(address_type),
        first_name = VALUES(first_name), last_name = VALUES(last_name), phone = VALUES(phone),
        street = VALUES(street), city = VALUES(city), province = VALUES(province),
        zip_code = VALUES(zip_code), is_default = VALUES(is_default)`,
      [
        address.id, userId, address.label, address.type, address.firstName, address.lastName,
        address.phone, address.address, address.city, address.province, address.zipCode, Boolean(address.isDefault),
      ]
    );
  }
  if (ids.size) {
    await executor.execute(
      `DELETE FROM customer_addresses WHERE user_id = ? AND address_id NOT IN (${[...ids].map(() => '?').join(', ')})`,
      [userId, ...ids]
    );
  } else {
    await executor.execute('DELETE FROM customer_addresses WHERE user_id = ?', [userId]);
  }
  return listCustomerAddresses(executor, userId);
}
