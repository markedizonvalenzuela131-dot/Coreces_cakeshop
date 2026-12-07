import 'dotenv/config';
import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, checkPoolHealth, closePool } from './db.js';
import { toSqlDateTime } from './dateTime.js';
import { getAllowedClientOrigins, isAllowedClientOrigin } from './corsPolicy.js';
import {
  findCategoryById,
  findProductById,
  listBestSellers,
  listCategories as queryCategories,
  listFeaturedProducts,
  listNewArrivals,
  listProducts,
} from './repositories/catalogRepository.js';
import {
  findRelationalPromotion,
  getRelationalOrder,
  insertRelationalOrder,
  insertRelationalPayment,
  listActiveRelationalPromotions,
  listCustomerAddresses,
  listRelationalCollection,
  listRelationalOrders,
  replaceCustomerAddresses,
  replaceRelationalCollection,
  reserveRelationalPromotionUsage,
  saveRelationalCustomRequest,
} from './repositories/relationalDomainRepository.js';
import { calculateOrderPromotionDiscount } from './services/promotionService.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters in server/.env.');
}

const app = express();
const port = Number(process.env.PORT || 3000);
const accessTtl = process.env.JWT_ACCESS_TTL || '15m';
const refreshTtl = process.env.JWT_REFRESH_TTL || '7d';
const adminCollections = new Set([
  'customers',
  'customRequests',
  'inventory',
  'inventory-history',
  'payments',
  'promotions',
  'pickupSchedules',
  'settings',
  'orders',
]);
const customerCollections = new Set(['cart', 'favorites', 'recentlyViewed']);
const customerReadableCollections = new Set([...customerCollections, 'orders', 'customRequests', 'pickupSchedules', 'customerAddresses']);
const orderTransitions = {
  Pending: ['Confirmed', 'Preparing', 'Ready for Pickup', 'Completed', 'Cancelled'],
  Confirmed: ['Preparing', 'Ready for Pickup', 'Completed', 'Cancelled'],
  Preparing: ['Ready for Pickup', 'Completed', 'Cancelled'],
  'Ready for Pickup': ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

const allowedClientOrigins = getAllowedClientOrigins({
  clientOrigin: process.env.CLIENT_ORIGIN,
  nodeEnv: process.env.NODE_ENV,
});

app.use(cors({
  origin: (origin, callback) => callback(null, isAllowedClientOrigin(origin, allowedClientOrigins)),
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

function sendData(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function sendError(res, message, status = 400) {
  return res.status(status).json({ success: false, message });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function createToken(user, type, expiresIn) {
  return jwt.sign({ sub: user.id, role: user.role, typ: type }, process.env.JWT_SECRET, { expiresIn });
}

function authRequired(req, res, next) {
  const value = req.get('authorization') || '';
  const token = value.startsWith('Bearer ') ? value.slice(7) : '';
  if (!token) return sendError(res, 'Authentication required.', 401);

  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    if (claims.typ !== 'access' || typeof claims.sub !== 'string') {
      return sendError(res, 'Invalid access token.', 401);
    }
    req.user = { id: claims.sub, role: claims.role };
    return next();
  } catch {
    return sendError(res, 'Your session has expired. Please sign in again.', 401);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return sendError(res, 'Not authorized.', 403);
    next();
  };
}

function toPublicUser(row) {
  return {
    id: row.user_id,
    role: row.role,
    name: `${row.first_name} ${row.last_name}`.trim(),
    email: row.email,
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    contactNumber: row.contact_number,
    address: row.address,
    accountStatus: row.account_status,
  };
}

function toCustomerProfile(row) {
  return {
    customerId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    contactNumber: row.contact_number,
    address: row.address,
    username: row.username,
    registrationDate: row.created_at,
    accountStatus: row.account_status,
  };
}

function normalizeProduct(row) {
  const images = typeof row.images === 'string' ? JSON.parse(row.images) : row.images;
  return {
    productId: row.product_id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    productName: row.product_name,
    description: row.description,
    // Product records and frontend prices are stored as whole PHP amounts; never rescale the real price.
    price: Number(row.price),
    availabilityStatus: row.availability_status,
    imageReference: row.image_reference,
    images: Array.isArray(images) && images.length ? images : [row.image_reference],
    featured: Boolean(row.featured),
    slug: row.slug,
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
    dateAdded: row.date_added,
    lastUpdated: row.last_updated,
  };
}

function normalizeCategory(row) {
  return {
    categoryId: row.category_id,
    categoryName: row.category_name,
    description: row.description,
    sortOrder: row.sort_order,
    imageUrl: row.image_url || undefined,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    productCount: Number(row.product_count || 0),
  };
}

app.get('/api/health', asyncRoute(async (_req, res) => {
  const health = await checkPoolHealth();
  if (!health.healthy) {
    console.error('Database health check failed:', health.error);
    return sendError(res, 'Database unavailable.', 503);
  }
  sendData(res, { status: 'ok', database: 'connected' });
}));

app.patch('/api/auth/me', authRequired, requireRole('customer'), asyncRoute(async (req, res) => {
  const fields = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    contactNumber: 'contact_number',
    address: 'address',
  };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(fields)) {
    if (Object.hasOwn(req.body || {}, key)) {
      if (typeof req.body[key] !== 'string' || !req.body[key].trim()) return sendError(res, `${key} cannot be empty.`);
      assignments.push(`\`${column}\` = ?`);
      values.push(req.body[key].trim());
    }
  }
  if (!assignments.length) return sendError(res, 'No profile fields provided.');
  values.push(req.user.id);
  try {
    await pool.execute(`UPDATE users SET ${assignments.join(', ')} WHERE user_id = ?`, values);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'That email is already in use.', 409);
    throw error;
  }
  const [rows] = await pool.execute('SELECT * FROM users WHERE user_id = ? LIMIT 1', [req.user.id]);
  sendData(res, toPublicUser(rows[0]));
}));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const { firstName, lastName, email, contactNumber, address, username, password, confirmPassword } = req.body || {};
  if (![firstName, lastName, email, contactNumber, address, username, password].every(value => typeof value === 'string' && value.trim())) {
    return sendError(res, 'Complete all required registration fields.');
  }
  if (password.length < 8) return sendError(res, 'Password must be at least 8 characters long.');
  if (confirmPassword !== undefined && password !== confirmPassword) return sendError(res, 'Passwords do not match.');

  const id = `cust-${crypto.randomUUID()}`;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.execute(
      `INSERT INTO users (user_id, username, email, password_hash, role, first_name, last_name, contact_number, address)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?)`,
      [id, normalizedUsername, normalizedEmail, passwordHash, firstName.trim(), lastName.trim(), contactNumber.trim(), address.trim()]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'That email or username is already registered.', 409);
    throw error;
  }

  const user = {
    id,
    role: 'customer',
    name: `${firstName.trim()} ${lastName.trim()}`,
    email: normalizedEmail,
    username: normalizedUsername,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    contactNumber: contactNumber.trim(),
    address: address.trim(),
    accountStatus: 'Active',
  };
  sendData(res, {
    user,
    tokens: {
      accessToken: createToken(user, 'access', accessTtl),
      refreshToken: createToken(user, 'refresh', refreshTtl),
      expiresIn: 900,
      tokenType: 'Bearer',
    },
  }, 201);
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const { username, password, role } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string' || !['customer', 'admin'].includes(role)) {
    return sendError(res, 'Invalid username or password.', 401);
  }
  const identifier = username.trim().toLowerCase();

  const [rows] = await pool.execute(
    `SELECT * FROM users WHERE (username = ? OR email = ?) AND role = ? LIMIT 1`,
    [identifier, identifier, role]
  );
  const record = rows[0];

  if (!record) {
    return sendError(res, 'Invalid username or password.', 401);
  }

  if (record.account_status !== 'Active') {
    return sendError(res, 'Invalid username or password.', 401);
  }

  const passwordMatch = await bcrypt.compare(password, record.password_hash);

  if (!passwordMatch) {
    return sendError(res, 'Invalid username or password.', 401);
  }

  const user = toPublicUser(record);
  sendData(res, {
    user,
    tokens: {
      accessToken: createToken(user, 'access', accessTtl),
      refreshToken: createToken(user, 'refresh', refreshTtl),
      expiresIn: 900,
      tokenType: 'Bearer',
    },
  });
}));

app.post('/api/auth/refresh', asyncRoute(async (req, res) => {
  const token = req.body?.refreshToken;
  if (typeof token !== 'string') return sendError(res, 'Refresh token required.', 401);
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    if (claims.typ !== 'refresh' || typeof claims.sub !== 'string') return sendError(res, 'Invalid refresh token.', 401);
    const [rows] = await pool.execute(
      'SELECT user_id, role FROM users WHERE user_id = ? AND account_status = ? LIMIT 1',
      [claims.sub, 'Active']
    );
    if (!rows[0]) return sendError(res, 'Account is inactive.', 401);
    const accessToken = createToken({ id: rows[0].user_id, role: rows[0].role }, 'access', accessTtl);
    return sendData(res, { accessToken });
  } catch {
    return sendError(res, 'Your session has expired. Please sign in again.', 401);
  }
}));

app.post('/api/auth/logout', (_req, res) => sendData(res, { loggedOut: true }));

app.get('/api/auth/me', authRequired, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM users WHERE user_id = ? LIMIT 1', [req.user.id]);
  if (!rows[0] || rows[0].account_status !== 'Active') return sendError(res, 'Account is unavailable.', 401);
  sendData(res, toPublicUser(rows[0]));
}));

app.get('/api/customers/profile', authRequired, requireRole('customer'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM users WHERE user_id = ? LIMIT 1', [req.user.id]);
  if (!rows[0] || rows[0].account_status !== 'Active') return sendError(res, 'Account is unavailable.', 401);
  sendData(res, toCustomerProfile(rows[0]));
}));

app.get('/api/products/categories/all', asyncRoute(async (_req, res) => {
  const { rows } = await queryCategories(pool);
  sendData(res, rows.map(normalizeCategory));
}));

app.get('/api/products/categories', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 100));
  const { rows, total } = await queryCategories(pool, { page, pageSize });
  sendData(res, {
    items: rows.map(normalizeCategory),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}));

app.get('/api/products/categories/:id', asyncRoute(async (req, res) => {
  const category = await findCategoryById(pool, req.params.id);
  if (!category) return sendError(res, 'Category not found.', 404);
  sendData(res, normalizeCategory(category));
}));

app.patch('/api/products/categories/reorder', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const orders = req.body?.categoryOrders;
  if (!Array.isArray(orders)) return sendError(res, 'Expected a categoryOrders array.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const item of orders) {
      if (typeof item.categoryId !== 'string' || !Number.isFinite(Number(item.sortOrder))) continue;
      await connection.execute(
        'UPDATE cake_categories SET sort_order = ? WHERE category_id = ?',
        [Number(item.sortOrder), item.categoryId]
      );
    }
    await connection.commit();
    sendData(res, { updated: orders.length });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/products/categories', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const { categoryName, description = '', sortOrder = 0, imageUrl, isActive = true } = req.body || {};
  if (typeof categoryName !== 'string' || !categoryName.trim()) return sendError(res, 'Category name is required.');
  const id = `cat-${crypto.randomUUID()}`;
  try {
    await pool.execute(
      'INSERT INTO cake_categories (category_id, category_name, description, sort_order, image_url, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [id, categoryName.trim(), description, Number(sortOrder) || 0, imageUrl || null, Boolean(isActive)]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'A category with this name already exists.', 409);
    throw error;
  }
  const category = await findCategoryById(pool, id);
  sendData(res, normalizeCategory(category), 201);
}));

app.patch('/api/products/categories/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const updates = req.body || {};
  const fields = {
    categoryName: 'category_name',
    description: 'description',
    sortOrder: 'sort_order',
    imageUrl: 'image_url',
    isActive: 'is_active',
  };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(fields)) {
    if (Object.hasOwn(updates, key)) {
      assignments.push(`\`${column}\` = ?`);
      values.push(key === 'isActive' ? Boolean(updates[key]) : updates[key]);
    }
  }
  if (!assignments.length) return sendError(res, 'No category fields provided.');
  values.push(req.params.id);
  const [result] = await pool.execute(`UPDATE cake_categories SET ${assignments.join(', ')} WHERE category_id = ?`, values);
  if (!result.affectedRows) return sendError(res, 'Category not found.', 404);
  const category = await findCategoryById(pool, req.params.id);
  sendData(res, normalizeCategory(category));
}));

app.delete('/api/products/categories/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM cake_categories WHERE category_id = ?', [req.params.id]);
    if (!result.affectedRows) return sendError(res, 'Category not found.', 404);
    sendData(res, { deleted: true });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') return sendError(res, 'Move or remove this category’s products before deleting it.', 409);
    throw error;
  }
}));

app.get(['/api/products', '/api/products/search'], asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 100));
  const numericPrice = value => {
    if (value === undefined) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const { rows, total } = await listProducts(pool, {
    search: typeof req.query.search === 'string' ? req.query.search : '',
    categoryId: typeof req.query.categoryId === 'string' ? req.query.categoryId : '',
    availabilityStatus: typeof req.query.availabilityStatus === 'string' ? req.query.availabilityStatus : '',
    featured: req.query.featured === 'true',
    priceMin: numericPrice(req.query.priceMin),
    priceMax: numericPrice(req.query.priceMax),
  }, { page, pageSize });
  sendData(res, { items: rows.map(normalizeProduct), total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}));

app.get('/api/products/featured', asyncRoute(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 8));
  const rows = await listFeaturedProducts(pool, limit);
  sendData(res, rows.map(normalizeProduct));
}));

app.get('/api/products/new-arrivals', asyncRoute(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 8));
  const rows = await listNewArrivals(pool, limit);
  sendData(res, rows.map(normalizeProduct));
}));

app.get('/api/products/best-sellers', asyncRoute(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 8));
  const rows = await listBestSellers(pool, limit);
  sendData(res, rows.map(normalizeProduct));
}));

app.get('/api/products/:id/card', asyncRoute(async (req, res) => {
  const row = await findProductById(pool, req.params.id);
  if (!row) return sendError(res, 'Product not found.', 404);
  const product = normalizeProduct(row);
  sendData(res, {
    productId: product.productId,
    productName: product.productName,
    description: product.description,
    price: product.price,
    imageReference: product.imageReference,
    availabilityStatus: product.availabilityStatus,
    categoryName: product.categoryName,
  });
}));

app.get('/api/products/:id', asyncRoute(async (req, res) => {
  const product = await findProductById(pool, req.params.id);
  if (!product) return sendError(res, 'Product not found.', 404);
  sendData(res, normalizeProduct(product));
}));

app.get('/api/admin/users', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 10));
  const search = typeof req.query.search === 'string' ? `%${req.query.search}%` : null;
  const where = search ? 'WHERE role = ? AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR username LIKE ?)' : 'WHERE role = ?';
  const args = search ? ['customer', search, search, search, search] : ['customer'];
  const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM users ${where}`, args);
  const [rows] = await pool.execute(
    `SELECT * FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...args, pageSize, (page - 1) * pageSize]
  );
  const total = Number(countRows[0].total);
  sendData(res, {
    items: rows.map(row => ({
      customerId: row.user_id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      contactNumber: row.contact_number,
      address: row.address,
      username: row.username,
      registrationDate: row.created_at,
      accountStatus: row.account_status,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}));

app.post('/api/admin/users', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const { firstName, lastName, email, contactNumber = '', address = '', accountStatus = 'Active' } = req.body || {};
  if (![firstName, lastName, email].every(value => typeof value === 'string' && value.trim())) {
    return sendError(res, 'First name, last name, and email are required.');
  }
  if (!['Active', 'Inactive', 'Suspended'].includes(accountStatus)) return sendError(res, 'Invalid account status.');
  const normalizedEmail = email.trim().toLowerCase();
  const usernameBase = normalizedEmail.split('@')[0].replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'customer';
  const username = `${usernameBase}-${crypto.randomBytes(3).toString('hex')}`;
  const temporaryPassword = crypto.randomBytes(18).toString('base64url');
  const id = `cust-${crypto.randomUUID()}`;
  try {
    await pool.execute(
      `INSERT INTO users (user_id, username, email, password_hash, role, first_name, last_name, contact_number, address, account_status)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, ?)`,
      [
        id,
        username,
        normalizedEmail,
        await bcrypt.hash(temporaryPassword, 12),
        firstName.trim(),
        lastName.trim(),
        String(contactNumber).trim(),
        String(address).trim(),
        accountStatus,
      ]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'An account already uses that email.', 409);
    throw error;
  }
  sendData(res, {
    customer: {
      customerId: id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      contactNumber: String(contactNumber).trim(),
      address: String(address).trim(),
      username,
      registrationDate: new Date().toISOString(),
      accountStatus,
    },
    temporaryPassword,
  }, 201);
}));

app.patch('/api/admin/users/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const fields = {
    accountStatus: 'account_status',
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    contactNumber: 'contact_number',
    address: 'address',
  };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(fields)) {
    if (Object.hasOwn(req.body || {}, key)) {
      if (key === 'accountStatus' && !['Active', 'Inactive', 'Suspended'].includes(req.body[key])) {
        return sendError(res, 'Invalid account status.');
      }
      if (key !== 'accountStatus' && (typeof req.body[key] !== 'string' || !req.body[key].trim())) {
        return sendError(res, `${key} cannot be empty.`);
      }
      assignments.push(`\`${column}\` = ?`);
      values.push(key === 'accountStatus' ? req.body[key] : req.body[key].trim());
    }
  }
  if (!assignments.length) return sendError(res, 'No customer fields provided.');
  values.push(req.params.id, 'customer');
  let result;
  try {
    [result] = await pool.execute(
      `UPDATE users SET ${assignments.join(', ')} WHERE user_id = ? AND role = ?`,
      values
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'That email is already in use.', 409);
    throw error;
  }
  if (!result.affectedRows) return sendError(res, 'Customer not found.', 404);
  const [rows] = await pool.execute('SELECT * FROM users WHERE user_id = ? LIMIT 1', [req.params.id]);
  const row = rows[0];
  sendData(res, {
    customerId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    contactNumber: row.contact_number,
    address: row.address,
    username: row.username,
    registrationDate: row.created_at,
    accountStatus: row.account_status,
  });
}));

app.delete('/api/admin/users/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const [result] = await pool.execute(
    'UPDATE users SET account_status = ? WHERE user_id = ? AND role = ?',
    ['Inactive', req.params.id, 'customer']
  );
  if (!result.affectedRows) return sendError(res, 'Customer not found.', 404);
  sendData(res, { deactivated: true });
}));

app.post('/api/products', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const data = req.body || {};
  if (!data.categoryId || typeof data.productName !== 'string' || !data.productName.trim() || !Number.isFinite(Number(data.price)) || Number(data.price) < 0) {
    return sendError(res, 'A category, product name, and valid price are required.');
  }
  const id = data.productId || `prod-${crypto.randomUUID()}`;
  const slug = data.slug || data.productName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  await pool.execute(
    `INSERT INTO cake_products
      (product_id, category_id, product_name, description, price, availability_status, image_reference, images, featured, slug, meta_title, meta_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, data.categoryId, data.productName.trim(), data.description || '', Number(data.price),
      data.availabilityStatus || 'Available', data.imageReference || '/placeholder-cake.svg',
      JSON.stringify(Array.isArray(data.images) && data.images.length ? data.images : [data.imageReference || '/placeholder-cake.svg']),
      Boolean(data.featured), slug, data.metaTitle || data.productName.trim(), data.metaDescription || data.description || '']
  );
  const product = await findProductById(pool, id);
  sendData(res, normalizeProduct(product), 201);
}));

app.patch('/api/products/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const fields = {
    categoryId: 'category_id',
    productName: 'product_name',
    description: 'description',
    price: 'price',
    availabilityStatus: 'availability_status',
    imageReference: 'image_reference',
    images: 'images',
    featured: 'featured',
    slug: 'slug',
    metaTitle: 'meta_title',
    metaDescription: 'meta_description',
  };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(fields)) {
    if (Object.hasOwn(req.body || {}, key)) {
      if (key === 'images' && !Array.isArray(req.body[key])) return sendError(res, 'Product images must be an array.');
      assignments.push(`\`${column}\` = ?`);
      values.push(
        key === 'featured' ? Boolean(req.body[key]) :
          key === 'images' ? JSON.stringify(req.body[key]) :
            req.body[key]
      );
    }
  }
  if (!assignments.length) return sendError(res, 'No product fields provided.');
  values.push(req.params.id);
  const [result] = await pool.execute(`UPDATE cake_products SET ${assignments.join(', ')} WHERE product_id = ?`, values);
  if (!result.affectedRows) return sendError(res, 'Product not found.', 404);
  const product = await findProductById(pool, req.params.id);
  sendData(res, normalizeProduct(product));
}));

app.delete('/api/products/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const [result] = await pool.execute('DELETE FROM cake_products WHERE product_id = ?', [req.params.id]);
  if (!result.affectedRows) return sendError(res, 'Product not found.', 404);
  sendData(res, { deleted: true });
}));

function canReadCollection(role, name) {
  return role === 'admin' ? adminCollections.has(name) : customerReadableCollections.has(name);
}

function canWriteCollection(role, name) {
  return role === 'admin' ? adminCollections.has(name) : customerCollections.has(name) || name === 'customerAddresses';
}

function getRecordId(record) {
  return record?.id || record?.orderId || record?.requestId || record?.inventoryId ||
    record?.cartItemId || record?.adjustmentId || record?.notificationId ||
    record?.paymentId || record?.promotionId || record?.pickupScheduleId ||
    record?.customerId || record?.settingId || record?.productId || record?.categoryId;
}

function parseRecordData(value) {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function getManilaDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidPickupTime(value) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d-(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return false;
  return value.slice(0, 5) < value.slice(6, 11);
}

function isPickupTimeInFuture(date, time, now = Date.now()) {
  const startTime = time?.slice(0, 5);
  if (!isValidDateOnly(date) || !isValidPickupTime(time)) return false;
  return new Date(`${date}T${startTime}:00+08:00`).getTime() > now;
}

function normalizePickupSchedule(row) {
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
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString(),
  };
}

function validatePickupScheduleInput(input, existing = null) {
  const preferredDate = input?.preferredDate ?? existing?.preferredDate;
  const preferredTime = input?.preferredTime ?? existing?.preferredTime;
  const availabilityFlag = input?.availabilityFlag ?? existing?.availabilityFlag ?? true;
  const notes = input?.notes ?? existing?.notes ?? '';
  const maxOrders = Number(input?.maxOrders ?? existing?.maxOrders ?? 5);
  const currentOrders = existing?.currentOrders ?? 0;

  if (!isValidDateOnly(preferredDate) || preferredDate < getManilaDate()) {
    return { error: 'Choose a valid pickup date that is today or later.' };
  }
  if (!isValidPickupTime(preferredTime)) return { error: 'Choose a valid pickup time range.' };
  if (typeof availabilityFlag !== 'boolean') return { error: 'Pickup availability must be true or false.' };
  if (typeof notes !== 'string' || notes.length > 500) return { error: 'Pickup notes must be 500 characters or fewer.' };
  if (!Number.isInteger(maxOrders) || maxOrders < 1 || maxOrders > 50 || maxOrders < currentOrders) {
    return { error: `Maximum orders must be between ${Math.max(1, currentOrders)} and 50.` };
  }

  const now = new Date().toISOString();
  return {
    schedule: {
      pickupScheduleId: existing?.pickupScheduleId,
      preferredDate,
      preferredTime,
      availabilityFlag,
      notes,
      maxOrders,
      currentOrders,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    },
  };
}

async function loadPickupSchedules(executor, lock = false) {
  const suffix = lock ? ' FOR UPDATE' : '';
  const [rows] = await executor.execute(`SELECT * FROM pickup_schedules${suffix}`);
  return rows.map(normalizePickupSchedule);
}

function pickupScheduleConflict(schedules, preferredDate, preferredTime, excludeId) {
  return schedules.some(schedule =>
    schedule.pickupScheduleId !== excludeId &&
    schedule.preferredDate === preferredDate &&
    schedule.preferredTime === preferredTime
  );
}

app.get('/api/pickup-schedules/availability', authRequired, requireRole('admin', 'customer'), asyncRoute(async (req, res) => {
  const date = req.query.date;
  if (!isValidDateOnly(date)) return sendError(res, 'A valid pickup date is required.');
  const schedules = await loadPickupSchedules(pool);
  const slots = schedules
    .filter(schedule => schedule.preferredDate === date)
    .map(schedule => ({
      startTime: schedule.preferredTime.slice(0, 5),
      endTime: schedule.preferredTime.slice(6, 11),
      label: schedule.preferredTime,
      isAvailable: schedule.availabilityFlag && schedule.currentOrders < schedule.maxOrders &&
        isPickupTimeInFuture(schedule.preferredDate, schedule.preferredTime),
    }));
  sendData(res, slots);
}));

app.get('/api/pickup-schedules', authRequired, requireRole('admin', 'customer'), asyncRoute(async (req, res) => {
  const { dateFrom, dateTo } = req.query;
  if (dateFrom && !isValidDateOnly(dateFrom)) return sendError(res, 'The start date is invalid.');
  if (dateTo && !isValidDateOnly(dateTo)) return sendError(res, 'The end date is invalid.');
  if (dateFrom && dateTo && dateFrom > dateTo) return sendError(res, 'The start date must be on or before the end date.');

  let schedules = await loadPickupSchedules(pool);
  if (dateFrom) schedules = schedules.filter(schedule => schedule.preferredDate >= dateFrom);
  if (dateTo) schedules = schedules.filter(schedule => schedule.preferredDate <= dateTo);
  if (req.query.availableOnly === 'true') {
    schedules = schedules.filter(schedule => schedule.availabilityFlag && schedule.currentOrders < schedule.maxOrders);
  }
  schedules.sort((a, b) => a.preferredDate.localeCompare(b.preferredDate) || a.preferredTime.localeCompare(b.preferredTime));

  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 100));
  const start = (page - 1) * pageSize;
  sendData(res, {
    items: schedules.slice(start, start + pageSize),
    total: schedules.length,
    page,
    pageSize,
    totalPages: Math.ceil(schedules.length / pageSize),
  });
}));

app.get('/api/pickup-schedules/:id', authRequired, requireRole('admin', 'customer'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT * FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1',
    [req.params.id]
  );
  if (!rows[0]) return sendError(res, 'Pickup schedule not found.', 404);
  sendData(res, normalizePickupSchedule(rows[0]));
}));

app.post('/api/pickup-schedules', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const validation = validatePickupScheduleInput(req.body);
  if (validation.error) return sendError(res, validation.error);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const schedules = await loadPickupSchedules(connection, true);
    if (pickupScheduleConflict(schedules, validation.schedule.preferredDate, validation.schedule.preferredTime)) {
      await connection.rollback();
      return sendError(res, 'A pickup slot already exists for that date and time.', 409);
    }
    const pickupScheduleId = `pickup-${crypto.randomUUID()}`;
    const schedule = { ...validation.schedule, pickupScheduleId };
    await connection.execute(
      `INSERT INTO pickup_schedules
       (pickup_schedule_id, preferred_date, preferred_time, availability_flag, notes, max_orders, current_orders)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        pickupScheduleId, schedule.preferredDate, schedule.preferredTime,
        schedule.availabilityFlag, schedule.notes, schedule.maxOrders,
      ]
    );
    await connection.commit();
    sendData(res, schedule, 201);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/pickup-schedules/bulk', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const inputs = req.body?.schedules;
  if (!Array.isArray(inputs) || inputs.length === 0 || inputs.length > 5000) {
    return sendError(res, 'Provide between 1 and 5000 pickup slots.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const schedules = await loadPickupSchedules(connection, true);
    const keys = new Set(schedules.map(schedule => `${schedule.preferredDate}|${schedule.preferredTime}`));
    const created = [];

    for (const input of inputs) {
      const validation = validatePickupScheduleInput(input);
      if (validation.error) {
        await connection.rollback();
        return sendError(res, validation.error);
      }
      const schedule = validation.schedule;
      const key = `${schedule.preferredDate}|${schedule.preferredTime}`;
      if (keys.has(key)) {
        await connection.rollback();
        return sendError(res, `A pickup slot already exists for ${schedule.preferredDate} at ${schedule.preferredTime}.`, 409);
      }
      keys.add(key);
      schedule.pickupScheduleId = `pickup-${crypto.randomUUID()}`;
      created.push(schedule);
      await connection.execute(
        `INSERT INTO pickup_schedules
         (pickup_schedule_id, preferred_date, preferred_time, availability_flag, notes, max_orders, current_orders)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [
          schedule.pickupScheduleId, schedule.preferredDate, schedule.preferredTime,
          schedule.availabilityFlag, schedule.notes, schedule.maxOrders,
        ]
      );
    }

    await connection.commit();
    sendData(res, created, 201);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.patch('/api/pickup-schedules/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT * FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1 FOR UPDATE',
      [req.params.id]
    );
    if (!rows[0]) {
      await connection.rollback();
      return sendError(res, 'Pickup schedule not found.', 404);
    }
    const existing = normalizePickupSchedule(rows[0]);
    const validation = validatePickupScheduleInput(req.body || {}, existing);
    if (validation.error) {
      await connection.rollback();
      return sendError(res, validation.error);
    }
    const schedules = await loadPickupSchedules(connection, true);
    if (pickupScheduleConflict(schedules, validation.schedule.preferredDate, validation.schedule.preferredTime, existing.pickupScheduleId)) {
      await connection.rollback();
      return sendError(res, 'A pickup slot already exists for that date and time.', 409);
    }
    const schedule = { ...validation.schedule, pickupScheduleId: existing.pickupScheduleId };
    await connection.execute(
      `UPDATE pickup_schedules
       SET preferred_date = ?, preferred_time = ?, availability_flag = ?, notes = ?, max_orders = ?
       WHERE pickup_schedule_id = ?`,
      [
        schedule.preferredDate, schedule.preferredTime, schedule.availabilityFlag,
        schedule.notes, schedule.maxOrders, existing.pickupScheduleId,
      ]
    );
    await connection.commit();
    sendData(res, schedule);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.delete('/api/pickup-schedules/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT * FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1 FOR UPDATE',
      [req.params.id]
    );
    if (!rows[0]) {
      await connection.rollback();
      return sendError(res, 'Pickup schedule not found.', 404);
    }
    const schedule = normalizePickupSchedule(rows[0]);
    if (schedule.currentOrders > 0) {
      await connection.rollback();
      return sendError(res, 'This pickup slot has orders reserved and cannot be deleted.', 409);
    }
    await connection.execute(
      'DELETE FROM pickup_schedules WHERE pickup_schedule_id = ?',
      [schedule.pickupScheduleId]
    );
    await connection.commit();
    sendData(res, { deleted: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/collections/:name', authRequired, asyncRoute(async (req, res) => {
  const { name } = req.params;
  if (!canReadCollection(req.user.role, name)) return sendError(res, 'Not authorized for this data collection.', 403);
  const relationalRecords = await listRelationalCollection(
    pool,
    name,
    req.user.role === 'customer' ? req.user.id : null
  );
  if (relationalRecords !== null) return sendData(res, relationalRecords);

  const sql = req.user.role === 'admin'
    ? 'SELECT record_id, record_data FROM app_records WHERE collection_name = ? ORDER BY updated_at DESC'
    : name === 'pickupSchedules'
      ? 'SELECT record_id, record_data FROM app_records WHERE collection_name = ? AND owner_id IS NULL ORDER BY updated_at DESC'
      : 'SELECT record_id, record_data FROM app_records WHERE collection_name = ? AND owner_id = ? ORDER BY updated_at DESC';
  const params = req.user.role === 'admin' || name === 'pickupSchedules' ? [name] : [name, req.user.id];
  const [rows] = await pool.execute(sql, params);
  const records = rows.map(row => typeof row.record_data === 'string' ? JSON.parse(row.record_data) : row.record_data);

  // Reconcile legacy promotion counters with successful orders so redemptions
  // made before usage tracking was added remain visible to administrators.
  if (req.user.role === 'admin' && name === 'promotions') {
    const [orderRows] = await pool.execute(
      'SELECT record_data FROM app_records WHERE collection_name = ? AND owner_id IS NOT NULL',
      ['orders']
    );
    const usageByCode = new Map();
    for (const row of orderRows) {
      const order = typeof row.record_data === 'string' ? JSON.parse(row.record_data) : row.record_data;
      const code = typeof order.promoCode === 'string' ? order.promoCode.trim().toUpperCase() : '';
      if (code) usageByCode.set(code, (usageByCode.get(code) || 0) + 1);
    }
    return sendData(res, records.map(promotion => {
      const code = typeof promotion.code === 'string' ? promotion.code.trim().toUpperCase() : '';
      return { ...promotion, usageCount: Math.max(Number(promotion.usageCount) || 0, usageByCode.get(code) || 0) };
    }));
  }

  sendData(res, records);
}));

app.get('/api/orders', authRequired, asyncRoute(async (req, res) => {
  if (!['admin', 'customer'].includes(req.user.role)) return sendError(res, 'Not authorized.', 403);
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(Number(req.query.pageSize) || 10)));
  const { items: orders, total } = await listRelationalOrders(pool, {
    userId: req.user.role === 'customer' ? req.user.id : null,
    statusName: typeof req.query.statusName === 'string' ? req.query.statusName : null,
    page,
    pageSize,
  });
  const items = orders.map(order => ({
    orderId: order.orderId,
    orderDate: order.orderDate,
    totalAmount: order.totalAmount,
    statusName: order.statusName,
    itemCount: order.itemCount ?? order.items?.length ?? 0,
    pickupDate: order.pickupDate || '',
    pickupTime: order.pickupTime || '',
    customerId: order.customerId,
    customerName: order.customerName,
    customerEmail: order.customerEmail || order.customer?.email || '',
    customerPhone: order.customerPhone || order.customer?.contactNumber || '',
    remarks: order.remarks || '',
    items: order.items || [],
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory || [],
  }));
  sendData(res, { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}));

app.get('/api/orders/:id', authRequired, asyncRoute(async (req, res) => {
  const order = await getRelationalOrder(pool, req.params.id);
  if (!order) return sendError(res, 'Order not found.', 404);
  if (req.user.role !== 'admin' && order.customerId !== req.user.id) return sendError(res, 'Order not found.', 404);
  sendData(res, order);
}));

app.put('/api/collections/:name', authRequired, asyncRoute(async (req, res) => {
  const { name } = req.params;
  if (!canWriteCollection(req.user.role, name)) return sendError(res, 'Not authorized for this data collection.', 403);
  if (!Array.isArray(req.body?.items)) return sendError(res, 'Expected an items array.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const relationalSaved = await replaceRelationalCollection(
      connection,
      name,
      req.body.items,
      { userId: req.user.id, role: req.user.role }
    );
    if (relationalSaved) {
      await connection.commit();
      sendData(res, { saved: req.body.items.length });
      return;
    }
    const submittedIds = [];

    // For promotions collection, fetch existing usageCount values to preserve them
    let existingUsageCounts = new Map();
    if (name === 'promotions' && req.user.role === 'admin') {
      const [existingPromos] = await connection.execute(
        `SELECT record_id, JSON_EXTRACT(record_data, '$.usageCount') as usageCount
         FROM app_records
         WHERE collection_name = 'promotions' AND owner_id IS NULL
         FOR UPDATE`
      );
      for (const row of existingPromos) {
        existingUsageCounts.set(String(row.record_id), Number(row.usageCount) || 0);
      }
    }
    for (const item of req.body.items) {
      const id = getRecordId(item);
      if (!id || !item || typeof item !== 'object') continue;
      submittedIds.push(String(id));

      let payload = item;
      let ownerId = null;
      if (req.user.role === 'customer') {
        ownerId = req.user.id;
        const [existing] = await connection.execute(
          'SELECT owner_id FROM app_records WHERE collection_name = ? AND record_id = ?',
          [name, String(id)]
        );
        if (existing[0] && existing[0].owner_id !== req.user.id) {
          await connection.rollback();
          return sendError(res, 'You cannot modify another user’s record.', 403);
        }
        if (name === 'orders') {
          payload = {
            ...item,
            customerId: req.user.id,
            statusName: existing[0] ? item.statusName : 'Pending',
            paymentStatus: existing[0] ? item.paymentStatus : 'Pending',
          };
        } else if (name === 'customRequests') {
          payload = {
            ...item,
            customerId: req.user.id,
            status: existing[0] ? item.status : 'submitted',
            quotedPrice: existing[0] ? item.quotedPrice : undefined,
            adminNotes: existing[0] ? item.adminNotes : undefined,
          };
        }
      } else {
        const [existing] = await connection.execute(
          'SELECT owner_id, record_data FROM app_records WHERE collection_name = ? AND record_id = ?',
          [name, String(id)]
        );
        ownerId = existing[0]?.owner_id ?? null;
        // For promotions, preserve existing usageCount if record exists
        if (name === 'promotions' && existing[0] && existing[0].record_data) {
          const existingPromo = typeof existing[0].record_data === 'string' ? JSON.parse(existing[0].record_data) : existing[0].record_data;
          if (typeof existingPromo.usageCount === 'number') {
            payload = { ...payload, usageCount: existingPromo.usageCount };
          }
        }
      }

      // For admin saving promotions, preserve usageCount from database
      if (name === 'promotions' && req.user.role === 'admin' && existingUsageCounts.has(String(id))) {
        payload = { ...payload, usageCount: existingUsageCounts.get(String(id)) };
      }

      await connection.execute(
        `INSERT INTO app_records (collection_name, record_id, owner_id, record_data)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE owner_id = COALESCE(owner_id, VALUES(owner_id)), record_data = VALUES(record_data)`,
        [name, String(id), ownerId, JSON.stringify(payload)]
      );
    }

    if (req.user.role === 'admin' && !['orders', 'customRequests'].includes(name)) {
      if (submittedIds.length) {
        const placeholders = submittedIds.map(() => '?').join(',');
        await connection.execute(
          `DELETE FROM app_records WHERE collection_name = ? AND owner_id IS NULL AND record_id NOT IN (${placeholders})`,
          [name, ...submittedIds]
        );
      } else {
        await connection.execute('DELETE FROM app_records WHERE collection_name = ? AND owner_id IS NULL', [name]);
      }
    } else if (req.user.role === 'customer') {
      if (submittedIds.length) {
        const placeholders = submittedIds.map(() => '?').join(',');
        await connection.execute(
          `DELETE FROM app_records
           WHERE collection_name = ? AND owner_id = ? AND record_id NOT IN (${placeholders})`,
          [name, req.user.id, ...submittedIds]
        );
      } else {
        await connection.execute(
          'DELETE FROM app_records WHERE collection_name = ? AND owner_id = ?',
          [name, req.user.id]
        );
      }
    }
    await connection.commit();
    sendData(res, { saved: req.body.items.length });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

// -----------------------------------------------------------------------------
// Promotion API Routes (Customer-facing)
// -----------------------------------------------------------------------------

// Get active promotions for customers
app.get('/api/promotions/active', asyncRoute(async (req, res) => {
  const promotions = await listActiveRelationalPromotions(pool);
  sendData(res, promotions);
}));

// Validate promotion code for customer
app.post('/api/promotions/validate', authRequired, requireRole('customer'), asyncRoute(async (req, res) => {
  const { code, orderAmount, productIds, categoryIds } = req.body || {};

  if (!code || typeof code !== 'string' || !code.trim()) {
    return sendError(res, 'Promotion code is required.');
  }
  if (typeof orderAmount !== 'number' || orderAmount < 0) {
    return sendError(res, 'Valid order amount is required.');
  }

  const promoCode = code.trim().toUpperCase();
  const now = new Date();

  // Get customer info for segment validation
  const [customerRows] = await pool.execute(
    'SELECT user_id, created_at FROM users WHERE user_id = ? LIMIT 1',
    [req.user.id]
  );
  const customer = customerRows[0];
  const isNewCustomer = customer ? (new Date(customer.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)) : false;
  const customerSegment = isNewCustomer ? 'new' : 'returning';

  // Get promotion from database
  const promotion = await findRelationalPromotion(pool, promoCode, { now });
  if (!promotion) {
    return sendData(res, { valid: false, discountAmount: 0, error: 'Invalid or expired promotion code.' });
  }

  // Check customer segment eligibility
  const applicableSegments = promotion.customerSegments || ['all'];
  if (!applicableSegments.includes('all') && !applicableSegments.includes(customerSegment)) {
    return sendData(res, { valid: false, discountAmount: 0, error: 'This promotion is not available for your account.' });
  }

  // Check minimum order amount
  const minOrderAmount = promotion.minOrderAmount || 0;
  if (orderAmount < minOrderAmount) {
    return sendData(res, { valid: false, discountAmount: 0, error: `Minimum order amount of ₱${minOrderAmount} required for this promotion.` });
  }

  // Check applicable categories
  if (promotion.applicableCategories && promotion.applicableCategories.length > 0 && categoryIds) {
    const hasApplicableCategory = categoryIds.some(id => promotion.applicableCategories.includes(id));
    if (!hasApplicableCategory) {
      return sendData(res, { valid: false, discountAmount: 0, error: 'This promotion is not applicable to items in your cart.' });
    }
  }

  // Check applicable products
  if (promotion.applicableProducts && promotion.applicableProducts.length > 0 && productIds) {
    const hasApplicableProduct = productIds.some(id => promotion.applicableProducts.includes(id));
    if (!hasApplicableProduct) {
      return sendData(res, { valid: false, discountAmount: 0, error: 'This promotion is not applicable to items in your cart.' });
    }
  }

  // Check usage limit (default usageCount to 0 if not present)
  const currentUsageCount = typeof promotion.usageCount === 'number' ? promotion.usageCount : 0;
  if (promotion.usageLimit && currentUsageCount >= promotion.usageLimit) {
    return sendData(res, { valid: false, discountAmount: 0, error: 'This promotion has reached its usage limit.' });
  }

  // Calculate discount based on promotion type
  let discountAmount = 0;
  switch (promotion.type) {
    case 'percentage':
      discountAmount = Math.round((orderAmount * promotion.value) / 100);
      if (promotion.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
      }
      break;
    case 'fixed':
      discountAmount = Math.min(promotion.value, orderAmount);
      break;
    case 'free_pickup':
      // Free pickup is handled separately - no monetary discount
      discountAmount = 0;
      break;
    case 'bundle':
      // Bundle discounts are complex - for now treat as percentage
      discountAmount = Math.round((orderAmount * promotion.value) / 100);
      if (promotion.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
      }
      break;
    case 'bogo':
      // BOGO - Buy X Get 1 Free: value = number of items to buy to get 1 free (e.g., value=1 means Buy 1 Get 1 Free)
      // Discount = 1 / (value + 1) of order amount (you pay for X items, get 1 free)
      // For validation preview, we estimate based on order amount proportion
      discountAmount = Math.round((orderAmount * 1) / (promotion.value + 1) * 100) / 100;
      if (promotion.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, promotion.maxDiscountAmount);
      }
      break;
    default:
      discountAmount = 0;
  }

  discountAmount = Math.min(discountAmount, orderAmount);

  sendData(res, {
    valid: true,
    promotion: {
      promotionId: promotion.promotionId,
      code: promotion.code,
      name: promotion.name,
      description: promotion.description,
      type: promotion.type,
      value: promotion.value,
      minOrderAmount: promotion.minOrderAmount,
      maxDiscountAmount: promotion.maxDiscountAmount,
      customerSegments: promotion.customerSegments,
      applicableCategories: promotion.applicableCategories,
      applicableProducts: promotion.applicableProducts,
      isStackable: promotion.isStackable,
    },
    discountAmount,
  });
}));

app.post('/api/orders', authRequired, requireRole('customer'), asyncRoute(async (req, res) => {
  const order = req.body;
  const orderId = getRecordId(order);
  const pickupScheduleId = order?.pickupSchedule?.pickupScheduleId || order?.pickupScheduleId;
  if (!orderId || !Array.isArray(order.items) || !order.items.length ||
      order.items.some(item => !item || typeof item !== 'object' || typeof item.productId !== 'string' || !item.productId.trim()) ||
      typeof pickupScheduleId !== 'string' || !pickupScheduleId.trim()) {
    return sendError(res, 'Order details and a pickup schedule are required.');
  }

  const supportedPaymentMethods = new Set(['Cash on Pickup', 'GCash', 'Bank Transfer']);
  if (!supportedPaymentMethods.has(order.paymentMethod)) {
    return sendError(res, 'Please select a supported payment method.');
  }

  const promoCode = order.promoCode == null
    ? undefined
    : typeof order.promoCode === 'string'
      ? order.promoCode.trim().toUpperCase()
      : null;
  if (promoCode === null) return sendError(res, 'Promotion code must be a string.');
  const validatedPromoCode = promoCode || null;

  const productIds = [...new Set(order.items.map(item => item.productId))];
  const placeholders = productIds.map(() => '?').join(',');
  const [products] = await pool.execute(
    `SELECT product_id, category_id, product_name, price, image_reference, availability_status
     FROM cake_products WHERE product_id IN (${placeholders})`,
    productIds
  );
  const productsById = new Map(products.map(product => [product.product_id, product]));
  const roundMoney = amount => Math.round((amount + Number.EPSILON) * 100) / 100;
  let subtotal = 0;
  const items = [];
  for (const item of order.items) {
    const product = productsById.get(item.productId);
    const quantity = Number(item.quantity);
    if (!product || product.availability_status !== 'Available') {
      return sendError(res, 'An order item is unavailable. Refresh the catalog and try again.', 409);
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return sendError(res, 'Order quantities must be between 1 and 20.');
    }
    const unitPriceAtOrder = Number(product.price);
    if (!Number.isFinite(Number(item.unitPriceAtOrder)) || roundMoney(Number(item.unitPriceAtOrder)) !== roundMoney(unitPriceAtOrder)) {
      return sendError(res, 'Cake prices changed. Refresh your cart and review the updated total before placing the order.', 409);
    }
    const lineTotal = roundMoney(unitPriceAtOrder * quantity);
    subtotal = roundMoney(subtotal + lineTotal);
    items.push({
      productId: product.product_id,
      productName: product.product_name,
      quantity,
      unitPriceAtOrder,
      lineTotal,
      imageReference: product.image_reference,
    });
  }

  let discountAmount = 0;
  let totalAmount = roundMoney(subtotal);
  let promotionId = null;
  const [customers] = await pool.execute(
    'SELECT first_name, last_name, email, contact_number, address, created_at FROM users WHERE user_id = ? LIMIT 1',
    [req.user.id]
  );
  if (!customers[0]) return sendError(res, 'Customer account could not be found.', 404);
  const customer = customers[0];
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [scheduleRows] = await connection.execute(
      'SELECT * FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1 FOR UPDATE',
      [pickupScheduleId]
    );
    if (!scheduleRows[0]) {
      await connection.rollback();
      return sendError(res, 'That pickup slot no longer exists. Please choose another time.', 409);
    }

    const schedule = normalizePickupSchedule(scheduleRows[0]);
    if (order.pickupDate !== schedule.preferredDate || order.pickupTime !== schedule.preferredTime) {
      await connection.rollback();
      return sendError(res, 'The selected pickup details do not match the schedule. Please choose the slot again.', 409);
    }
    if (!schedule.availabilityFlag || schedule.currentOrders >= schedule.maxOrders ||
        !isPickupTimeInFuture(schedule.preferredDate, schedule.preferredTime)) {
      await connection.rollback();
      return sendError(res, 'That pickup slot is no longer available. Please choose another time.', 409);
    }

    const now = new Date().toISOString();
    if (validatedPromoCode) {
      const reservation = await reserveRelationalPromotionUsage(connection, validatedPromoCode, now);
      if (!reservation.reserved) {
        await connection.rollback();
        return sendError(
          res,
          reservation.reason === 'limit'
            ? 'This promotion has reached its usage limit.'
            : 'The promotion code is invalid or expired.',
          409
        );
      }
      const promotion = reservation.promotion;
      promotionId = promotion.promotionId;
      const isNewCustomer = new Date(customer.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const customerSegment = isNewCustomer ? 'new' : 'returning';
      const applicableSegments = Array.isArray(promotion.customerSegments) ? promotion.customerSegments : ['all'];
      if (!applicableSegments.includes('all') && !applicableSegments.includes(customerSegment)) {
        await connection.rollback();
        return sendError(res, 'This promotion is not available for your account.', 409);
      }

      const applicableCategories = Array.isArray(promotion.applicableCategories) ? promotion.applicableCategories : [];
      const applicableProducts = Array.isArray(promotion.applicableProducts) ? promotion.applicableProducts : [];
      if ((applicableCategories.length && !products.some(product => applicableCategories.includes(product.category_id))) ||
          (applicableProducts.length && !productIds.some(id => applicableProducts.includes(id)))) {
        await connection.rollback();
        return sendError(res, 'This promotion is not applicable to items in your cart.', 409);
      }

      const minimumOrderAmount = Number(promotion.minOrderAmount) || 0;
      if (subtotal < minimumOrderAmount) {
        await connection.rollback();
        return sendError(res, `Minimum order amount of ₱${minimumOrderAmount} required for this promotion.`, 409);
      }
      discountAmount = calculateOrderPromotionDiscount(promotion, subtotal);
      totalAmount = roundMoney(subtotal - discountAmount);
    }

    const reservedSchedule = { ...schedule, currentOrders: schedule.currentOrders + 1, updatedAt: now };
    await connection.execute(
      'UPDATE pickup_schedules SET current_orders = current_orders + 1 WHERE pickup_schedule_id = ?',
      [pickupScheduleId]
    );

    const payload = {
      ...order,
      orderId: String(orderId),
      customerId: req.user.id,
      customerName: `${customer.first_name} ${customer.last_name}`.trim(),
      customerEmail: customer.email,
      customerPhone: customer.contact_number,
      items,
      itemCount: items.reduce((count, item) => count + item.quantity, 0),
      subtotal,
      totalAmount,
      discountAmount,
      promoCode: validatedPromoCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: 'Pending',
      statusName: 'Pending',
      orderDate: now,
      pickupDate: schedule.preferredDate,
      pickupTime: schedule.preferredTime,
      pickupSchedule: reservedSchedule,
      statusHistory: [{ status: 'Pending', date: now, note: 'Order received' }],
    };
    payload.pickupScheduleId = pickupScheduleId;
    await insertRelationalOrder(connection, payload, promotionId);

    // Create corresponding payment record
    const paymentId = `pay-${crypto.randomUUID()}`;
    const paymentPayload = {
      paymentId,
      orderId: String(orderId),
      orderNumber: String(orderId),
      customerName: payload.customerName,
      amount: totalAmount,
      currency: 'PHP',
      method: order.paymentMethod, // Uses backend format: 'Cash on Pickup', 'GCash', 'Bank Transfer'
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };
    await insertRelationalPayment(connection, paymentPayload, req.user.id);

    await connection.commit();
    sendData(res, payload, 201);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.delete('/api/orders/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const [payments] = await pool.execute('SELECT payment_id FROM payments WHERE order_id = ? LIMIT 1', [req.params.id]);
  if (payments.length) return sendError(res, 'Orders with payment records are retained for audit and cannot be deleted.', 409);
  const [result] = await pool.execute('DELETE FROM orders WHERE order_id = ?', [req.params.id]);
  if (!result.affectedRows) return sendError(res, 'Order not found.', 404);
  sendData(res, { deleted: true });
}));

app.post('/api/orders/:id/cancel', authRequired, asyncRoute(async (req, res) => {
  const foundOrder = await getRelationalOrder(pool, req.params.id);
  if (!foundOrder || (req.user.role !== 'admin' && foundOrder.customerId !== req.user.id)) {
    return sendError(res, 'Order not found.', 404);
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [lockedRows] = await connection.execute(
      'SELECT status_name FROM orders WHERE order_id = ? FOR UPDATE',
      [req.params.id]
    );
    if (!lockedRows[0]) {
      await connection.rollback();
      return sendError(res, 'Order not found.', 404);
    }
    if (!orderTransitions[lockedRows[0].status_name]?.includes('Cancelled')) {
      await connection.rollback();
      return sendError(res, 'This order can no longer be cancelled.', 409);
    }
    const order = await getRelationalOrder(connection, req.params.id);
    const pickupScheduleId = order.pickupScheduleId;
    const timestamp = new Date();
    const now = timestamp.toISOString();
    const databaseNow = toSqlDateTime(timestamp);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.slice(0, 500) : '';
    const updated = {
      ...order,
      statusName: 'Cancelled',
      cancelReason: reason,
      statusHistory: [...(order.statusHistory || []), { status: 'Cancelled', date: now, note: reason || 'Order cancelled' }],
    };
    await connection.execute(
      'UPDATE orders SET status_name = ? WHERE order_id = ?',
      ['Cancelled', req.params.id]
    );
    await connection.execute(
      `INSERT INTO order_status_history (history_id, order_id, status_name, changed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      [`${req.params.id}:${crypto.randomUUID()}`, req.params.id, 'Cancelled', databaseNow, reason || 'Order cancelled']
    );

    if (pickupScheduleId) {
      const [scheduleRows] = await connection.execute(
        'SELECT current_orders FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1 FOR UPDATE',
        [pickupScheduleId]
      );
      if (scheduleRows[0]) {
        await connection.execute(
          'UPDATE pickup_schedules SET current_orders = GREATEST(current_orders - 1, 0) WHERE pickup_schedule_id = ?',
          [pickupScheduleId]
        );
      }
    }

    await connection.commit();
    sendData(res, updated);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.patch('/api/orders/:id/status', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const status = req.body?.statusName;
  if (!Object.hasOwn(orderTransitions, status)) return sendError(res, 'Invalid order status.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [lockedRows] = await connection.execute(
      'SELECT status_name, payment_status, pickup_schedule_id FROM orders WHERE order_id = ? FOR UPDATE',
      [req.params.id]
    );
    if (!lockedRows[0]) {
      await connection.rollback();
      return sendError(res, 'Order not found.', 404);
    }
    const order = await getRelationalOrder(connection, req.params.id);
    if (status !== lockedRows[0].status_name && !orderTransitions[lockedRows[0].status_name]?.includes(status)) {
      await connection.rollback();
      return sendError(res, `Cannot change an order from ${lockedRows[0].status_name} to ${status}.`, 409);
    }
    const isCancellation = status === 'Cancelled' && lockedRows[0].status_name !== 'Cancelled';
    const pickupScheduleId = lockedRows[0].pickup_schedule_id;
    const timestamp = new Date();
    const now = timestamp.toISOString();
    const databaseNow = toSqlDateTime(timestamp);
    const note = typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.slice(0, 500)
      : `Status updated to ${status}`;
    const updated = {
      ...order,
      statusName: status,
      paymentStatus: status === 'Completed' ? 'Paid' : order.paymentStatus,
      statusHistory: [...(order.statusHistory || []), { status, date: now, note }],
    };
    await connection.execute(
      'UPDATE orders SET status_name = ?, payment_status = ? WHERE order_id = ?',
      [status, status === 'Completed' ? 'Paid' : lockedRows[0].payment_status, req.params.id]
    );
    await connection.execute(
      `INSERT INTO order_status_history (history_id, order_id, status_name, changed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      [`${req.params.id}:${crypto.randomUUID()}`, req.params.id, status, databaseNow, note]
    );

    // Sync payment status when order is marked as Completed
    if (status === 'Completed' && lockedRows[0].payment_status !== 'Paid') {
      await connection.execute(
        `UPDATE payments SET status = 'Paid', paid_at = ?, updated_at = ?
         WHERE order_id = ?`,
        [databaseNow, databaseNow, req.params.id]
      );
    }

    if (isCancellation && pickupScheduleId) {
      const [scheduleRows] = await connection.execute(
        'SELECT current_orders FROM pickup_schedules WHERE pickup_schedule_id = ? LIMIT 1 FOR UPDATE',
        [pickupScheduleId]
      );
      if (scheduleRows[0]) {
        await connection.execute(
          'UPDATE pickup_schedules SET current_orders = GREATEST(current_orders - 1, 0) WHERE pickup_schedule_id = ?',
          [pickupScheduleId]
        );
      }
    }

    await connection.commit();
    sendData(res, updated);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/custom-requests', authRequired, requireRole('customer'), asyncRoute(async (req, res) => {
  const request = req.body;
  const requestId = getRecordId(request);
  if (!requestId || typeof request.description !== 'string' || !request.description.trim()) {
    return sendError(res, 'Custom cake request details are incomplete.');
  }
  const payload = await saveRelationalCustomRequest(
    pool,
    { ...request, requestId: String(requestId), customerId: req.user.id },
    req.user.id,
    false
  );
  sendData(res, payload, 201);
}));

app.patch('/api/custom-requests/:id', authRequired, requireRole('admin'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT request_id FROM custom_requests WHERE request_id = ? LIMIT 1', [req.params.id]);
  if (!rows[0]) return sendError(res, 'Custom request not found.', 404);
  const updated = await saveRelationalCustomRequest(
    pool,
    { ...req.body, requestId: req.params.id },
    req.user.id,
    true
  );
  sendData(res, updated);
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'A record with that identifier already exists.', 409);
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_ROW_IS_REFERENCED_2') {
    return sendError(res, 'The operation conflicts with related records.', 409);
  }
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return sendError(res, error.message, error.status);
  }
  return sendError(res, 'The server could not complete the request.', 500);
});

const health = await checkPoolHealth();
if (!health.healthy) {
  throw new Error(`Database connection failed: ${health.error}`);
}
console.log(`Connected to MySQL database "${process.env.DB_NAME}".`);

const server = app.listen(port, () => {
  console.log(`CorecesCake API listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close();
  await closePool();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
