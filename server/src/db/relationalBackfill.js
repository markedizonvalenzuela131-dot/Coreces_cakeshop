function parseRecordData(value) {
  const parsed = typeof value === 'string' ? JSON.parse(value) : value;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Record data must be a JSON object.');
  }
  return parsed;
}

function toSqlDate(value) {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString().slice(0, 23).replace('T', ' ');
}

function toMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 && amount <= 9999999999.99 ? amount.toFixed(2) : null;
}

export function mapLegacyPickupSchedule(row) {
  const data = parseRecordData(row.record_data);
  const id = data.pickupScheduleId || row.record_id;
  const preferredDate = data.preferredDate;
  const preferredTime = data.preferredTime;
  const date = typeof preferredDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(preferredDate)
    ? new Date(`${preferredDate}T00:00:00.000Z`)
    : null;
  if (!id || String(id).length > 100 || !date || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== preferredDate) {
    throw new Error('Pickup schedule has an invalid ID or date.');
  }
  if (typeof preferredTime !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d$/.test(preferredTime)) {
    throw new Error('Pickup schedule has an invalid time range.');
  }
  const maxOrders = Number(data.maxOrders ?? 5);
  const currentOrders = Number(data.currentOrders ?? 0);
  if (!Number.isInteger(maxOrders) || maxOrders < 1 || !Number.isInteger(currentOrders) || currentOrders < 0) {
    throw new Error('Pickup schedule has invalid capacity values.');
  }
  const createdAt = toSqlDate(data.createdAt) || toSqlDate(row.updated_at);
  const updatedAt = toSqlDate(data.updatedAt) || toSqlDate(row.updated_at);
  if (!createdAt || !updatedAt || (typeof data.notes === 'string' && data.notes.length > 500)) {
    throw new Error('Pickup schedule has invalid timestamps or notes.');
  }
  return {
    pickupScheduleId: String(id),
    preferredDate,
    preferredTime,
    availabilityFlag: data.availabilityFlag === true,
    notes: typeof data.notes === 'string' ? data.notes : '',
    maxOrders,
    currentOrders,
    createdAt,
    updatedAt,
  };
}

export function mapLegacyOrder(row, { userIds, scheduleIds, productIds }) {
  const data = parseRecordData(row.record_data);
  const orderId = String(data.orderId || row.record_id);
  const customerId = String(data.customerId || row.owner_id || '');
  const orderDate = toSqlDate(data.orderDate || data.createdAt);
  const totalAmount = toMoney(data.totalAmount);
  if (!orderId || orderId.length > 100 || !userIds.has(customerId) || !orderDate || totalAmount === null ||
      !Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('Order is missing a valid ID, existing customer, date, total, or items array.');
  }
  const items = data.items.map((item, index) => {
    if (!item || typeof item !== 'object' || typeof item.productId !== 'string' ||
        typeof item.productName !== 'string' || item.productName.length > 200) {
      throw new Error(`Order item ${index + 1} has invalid product snapshot data.`);
    }
    const quantity = Number(item?.quantity);
    const unitPrice = toMoney(item?.unitPriceAtOrder);
    const lineTotal = toMoney(item?.lineTotal ?? (Number(unitPrice) * quantity));
    if (!Number.isInteger(quantity) || quantity < 1 || unitPrice === null || lineTotal === null) {
      throw new Error(`Order item ${index + 1} has invalid quantity or price values.`);
    }
    return {
      orderItemId: `${orderId}:${index + 1}`,
      orderId,
      productId: productIds.has(String(item.productId)) ? String(item.productId) : null,
      productName: typeof item.productName === 'string' ? item.productName : '',
      imageReference: typeof item.imageReference === 'string' ? item.imageReference : null,
      quantity,
      unitPriceAtOrder: unitPrice,
      lineTotal,
    };
  });
  const history = (Array.isArray(data.statusHistory) ? data.statusHistory : []).map((entry, index) => {
    const changedAt = toSqlDate(entry?.date);
    if (!entry || typeof entry.status !== 'string' || entry.status.length > 32 ||
        !changedAt || (typeof entry.note === 'string' && entry.note.length > 500)) {
      throw new Error(`Order status history entry ${index + 1} is invalid.`);
    }
    return {
      historyId: `${orderId}:${index + 1}`,
      orderId,
      statusName: entry.status,
      changedAt,
      note: typeof entry.note === 'string' ? entry.note : '',
    };
  });
  const discountAmount = toMoney(data.discountAmount ?? 0);
  if (discountAmount === null) throw new Error('Order has an invalid discount amount.');
  const pickupScheduleId = data.pickupSchedule?.pickupScheduleId || data.pickupScheduleId;
  if (pickupScheduleId && !scheduleIds.has(String(pickupScheduleId))) {
    throw new Error('Order references a pickup schedule that is not available for backfill.');
  }
  const firstName = data.customer?.firstName || '';
  const lastName = data.customer?.lastName || '';
  const subtotal = toMoney(data.subtotal ?? items.reduce((sum, item) => sum + Number(item.lineTotal), 0));
  const customerName = String(data.customerName || `${firstName} ${lastName}`.trim());
  const customerEmail = data.customerEmail || data.customer?.email || null;
  const customerPhone = data.customerPhone || data.customer?.contactNumber || null;
  const statusName = typeof data.statusName === 'string' ? data.statusName : 'Pending';
  const paymentMethod = typeof data.paymentMethod === 'string' ? data.paymentMethod : null;
  const paymentStatus = typeof data.paymentStatus === 'string' ? data.paymentStatus : 'Pending';
  if (subtotal === null || customerName.length > 201 ||
      (typeof customerEmail === 'string' && customerEmail.length > 255) ||
      (typeof customerPhone === 'string' && customerPhone.length > 30) ||
      (typeof data.promoCode === 'string' && data.promoCode.length > 100) ||
      (typeof data.remarks === 'string' && data.remarks.length > 65535) ||
      statusName.length > 32 || paymentStatus.length > 24 ||
      (paymentMethod !== null && paymentMethod.length > 40) ||
      history.some(entry => entry.note.length > 500)) {
    throw new Error('Order contains data that exceeds relational column limits.');
  }

  return {
    orderId,
    customerId,
    pickupScheduleId: scheduleIds.has(String(pickupScheduleId)) ? String(pickupScheduleId) : null,
    orderDate,
    statusName,
    paymentMethod,
    paymentStatus,
    subtotal,
    discountAmount,
    totalAmount,
    promoCode: typeof data.promoCode === 'string' ? data.promoCode : null,
    customerName,
    customerEmail: typeof customerEmail === 'string' ? customerEmail : null,
    customerPhone: typeof customerPhone === 'string' ? customerPhone : null,
    remarks: typeof data.remarks === 'string' ? data.remarks : null,
    items,
    history,
  };
}

export function mapLegacyPayment(row, { orderIds, userIds }) {
  const data = parseRecordData(row.record_data);
  const paymentId = String(data.paymentId || row.record_id);
  const orderId = String(data.orderId || '');
  const amount = toMoney(data.amount);
  const createdAt = toSqlDate(data.createdAt);
  const updatedAt = toSqlDate(data.updatedAt || data.createdAt);
  const refundedAmount = data.refundedAmount == null ? null : toMoney(data.refundedAmount);
  const currency = String(data.currency || 'PHP');
  const orderNumber = String(data.orderNumber || orderId);
  const customerName = String(data.customerName || '');
  if (!paymentId || !orderIds.has(orderId) || amount === null || !createdAt || !updatedAt ||
      typeof data.method !== 'string' || data.method.length > 40 ||
      paymentId.length > 100 || orderNumber.length > 100 || customerName.length > 201 ||
      currency.length !== 3 ||
      (data.status != null && String(data.status).length > 24) ||
      (data.transactionId != null && String(data.transactionId).length > 255) ||
      (data.refundReason != null && String(data.refundReason).length > 500) ||
      (data.refundedAmount != null && refundedAmount === null)) {
    throw new Error('Payment is missing a valid ID, mapped order, amount, method, or timestamps.');
  }
  const customerId = String(row.owner_id || data.customerId || '');
  return {
    paymentId,
    orderId,
    customerId: userIds.has(customerId) ? customerId : null,
    orderNumber,
    customerName,
    amount,
    currency,
    method: data.method.slice(0, 40),
    status: String(data.status || 'Pending').slice(0, 24),
    transactionId: typeof data.transactionId === 'string' ? data.transactionId.slice(0, 255) : null,
    paidAt: toSqlDate(data.paidAt),
    refundedAmount,
    refundedAt: toSqlDate(data.refundedAt),
    refundReason: typeof data.refundReason === 'string' ? data.refundReason.slice(0, 500) : null,
    createdAt,
    updatedAt,
  };
}

export function mapLegacyInventoryItem(row) {
  const data = parseRecordData(row.record_data);
  const inventoryId = String(data.inventoryId || row.record_id || '');
  const productName = String(data.productName || '').trim();
  const categoryName = String(data.categoryName || '');
  const currentStock = Number(data.currentStock ?? 0);
  const reservedStock = Number(data.reservedStock ?? 0);
  const reorderLevel = Number(data.reorderLevel ?? 0);
  const maxStockLevel = Number(data.maxStockLevel ?? currentStock);
  const unitCost = toMoney(data.unitCost ?? 0);
  const productReference = data.productId == null ? null : String(data.productId);
  if (!inventoryId || inventoryId.length > 100 || !productName || productName.length > 200 ||
      categoryName.length > 120 || !Number.isInteger(currentStock) || !Number.isInteger(reservedStock) ||
      !Number.isInteger(reorderLevel) || !Number.isInteger(maxStockLevel) ||
      [currentStock, reservedStock, reorderLevel, maxStockLevel].some(value => value > 2147483647) ||
      currentStock < reservedStock || reservedStock < 0 || reorderLevel < 0 ||
      maxStockLevel < currentStock || unitCost === null ||
      (productReference !== null && productReference.length > 100)) {
    throw new Error('Inventory item has invalid ID, stock values, or descriptive fields.');
  }
  return {
    inventoryId,
    productReference,
    itemName: productName,
    categoryName,
    currentStock,
    reservedStock,
    reorderLevel,
    maxStockLevel,
    unitCost,
    isDiscontinued: data.status === 'discontinued',
    createdAt: toSqlDate(data.createdAt) || toSqlDate(row.updated_at),
    updatedAt: toSqlDate(data.updatedAt) || toSqlDate(row.updated_at),
  };
}

export function mapLegacyPromotion(row, { categoryIds, productIds, usageByCode = new Map() }) {
  const data = parseRecordData(row.record_data);
  const promotionId = String(data.promotionId || row.record_id || '');
  const code = String(data.code || '').trim().toUpperCase();
  const name = String(data.name || '').trim();
  const description = String(data.description || '');
  const types = new Set(['percentage', 'fixed', 'free_pickup', 'bogo', 'bundle']);
  const statuses = new Set(['active', 'inactive', 'scheduled', 'expired']);
  const value = toMoney(data.value);
  const minOrderAmount = toMoney(data.minOrderAmount ?? 0);
  const maxDiscountAmount = data.maxDiscountAmount == null ? null : toMoney(data.maxDiscountAmount);
  const usageLimit = data.usageLimit == null || Number(data.usageLimit) === 0 ? null : Number(data.usageLimit);
  const startDate = toSqlDate(data.startDate);
  const endDate = toSqlDate(data.endDate);
  const startsAt = startDate ? startDate.slice(0, 19) : null;
  const endsAt = endDate ? endDate.slice(0, 19) : null;
  const categories = data.applicableCategories == null ? [] : data.applicableCategories;
  const products = data.applicableProducts == null ? [] : data.applicableProducts;
  const segments = data.customerSegments == null || data.customerSegments.length === 0 ? ['all'] : data.customerSegments;
  const validSegments = new Set(['new', 'returning', 'vip', 'all']);
  if (!promotionId || promotionId.length > 100 || !code || code.length > 100 ||
      !name || name.length > 150 || description.length > 65535 ||
      !types.has(data.type) || !statuses.has(data.status) || value === null ||
      minOrderAmount === null || (data.maxDiscountAmount != null && maxDiscountAmount === null) ||
      (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 0 || usageLimit > 4294967295)) ||
      !startsAt || !endsAt || new Date(startsAt) > new Date(endsAt) ||
      !Array.isArray(categories) || !Array.isArray(products) || !Array.isArray(segments) ||
      segments.some(segment => !validSegments.has(String(segment)))) {
    throw new Error('Promotion has invalid identifiers, values, dates, status, or eligibility rules.');
  }
  const categoryRules = [...new Set(categories.map(String))];
  const productRules = [...new Set(products.map(String))];
  if (categoryRules.some(id => !categoryIds.has(id))) {
    throw new Error('Promotion references a category that does not exist.');
  }
  if (productRules.some(id => !productIds.has(id))) {
    throw new Error('Promotion references a product that does not exist.');
  }
  const usageCount = Math.max(0, Number(data.usageCount) || 0, usageByCode.get(code) || 0);
  if (usageCount > 4294967295) throw new Error('Promotion usage count exceeds the supported range.');
  const createdAt = toSqlDate(data.createdAt) || toSqlDate(row.updated_at);
  const updatedAt = toSqlDate(data.updatedAt) || toSqlDate(row.updated_at);
  if (!createdAt || !updatedAt) throw new Error('Promotion has invalid timestamps.');
  return {
    promotionId,
    code,
    name,
    description,
    type: data.type,
    value,
    minOrderAmount,
    maxDiscountAmount,
    usageLimit,
    usageCount,
    startsAt,
    endsAt,
    status: data.status,
    isStackable: Boolean(data.isStackable),
    applicableCategories: categoryRules,
    applicableProducts: productRules,
    customerSegments: [...new Set(segments.map(String))],
    createdAt,
    updatedAt,
  };
}

export function mapLegacyCustomRequest(row, { userIds, usersById = new Map() }) {
  const data = parseRecordData(row.record_data);
  const requestId = String(data.requestId || row.record_id || '');
  const customerId = String(data.customerId || row.owner_id || '');
  const customer = usersById.get(customerId);
  const preferredDate = String(data.preferredDate || '').slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(preferredDate)
    ? new Date(`${preferredDate}T00:00:00.000Z`)
    : null;
  const customerName = String(data.customerName || '').trim() ||
    `${customer?.first_name || ''} ${customer?.last_name || ''}`.trim();
  const customerEmail = String(data.customerEmail || '').trim() || String(customer?.email || '').trim();
  const customerPhone = String(data.customerPhone || '').trim() || String(customer?.contact_number || '').trim();
  const occasion = String(data.occasion || '').trim();
  const description = String(data.description || '').trim();
  const status = String(data.status || 'submitted');
  const budgetMin = data.budgetMin == null ? null : toMoney(data.budgetMin);
  const budgetMax = data.budgetMax == null ? null : toMoney(data.budgetMax);
  const quotedPrice = data.quotedPrice == null ? null : toMoney(data.quotedPrice);
  const flavors = data.flavorPreferences == null ? [] : data.flavorPreferences;
  const references = data.designReferences == null ? [] : data.designReferences;
  const createdAt = toSqlDate(data.createdAt) || toSqlDate(row.updated_at);
  const updatedAt = toSqlDate(data.updatedAt) || toSqlDate(row.updated_at);
  if (!requestId || requestId.length > 100 || !userIds.has(customerId) ||
      !customerName || customerName.length > 100 || !customerEmail || customerEmail.length > 255 ||
      !customerPhone || customerPhone.length > 30 || !occasion || occasion.length > 100 ||
      !description || !date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== preferredDate ||
      budgetMin === null && data.budgetMin != null || budgetMax === null && data.budgetMax != null ||
      quotedPrice === null && data.quotedPrice != null || status.length > 24 ||
      !Array.isArray(flavors) || flavors.some(flavor => typeof flavor !== 'string' || flavor.length > 120) ||
      !Array.isArray(references) || references.some(reference => typeof reference !== 'string') ||
      !createdAt || !updatedAt || String(data.adminNotes || '').length > 65535) {
    throw new Error('Custom request has invalid customer, contact, date, budget, or detail data.');
  }
  return {
    requestId,
    customerId,
    customerName,
    customerEmail,
    customerPhone,
    occasion,
    description,
    preferredDate,
    budgetMin,
    budgetMax,
    status,
    quotedPrice,
    adminNotes: data.adminNotes || null,
    flavorPreferences: flavors,
    designReferences: references,
    createdAt,
    updatedAt,
  };
}

export { parseRecordData };
