const PRODUCT_SELECT = `
  SELECT p.product_id, p.category_id, p.product_name, p.description, p.price,
    p.availability_status, p.image_reference, p.images, p.featured, p.slug,
    p.meta_title, p.meta_description, p.date_added, p.last_updated,
    c.category_name
  FROM cake_products p
  JOIN cake_categories c ON c.category_id = p.category_id
`;

const CATEGORY_SELECT = `
  SELECT c.category_id, c.category_name, c.description, c.sort_order, c.image_url,
    c.is_active, c.created_at, c.updated_at, COUNT(p.product_id) AS product_count
  FROM cake_categories c
  LEFT JOIN cake_products p ON p.category_id = c.category_id
`;

export async function listCategories(pool, pagination) {
  const where = 'WHERE c.is_active = TRUE';
  const [countRows] = await pool.execute(
    'SELECT COUNT(*) AS total FROM cake_categories WHERE is_active = TRUE'
  );
  const total = Number(countRows[0].total);
  const parameters = [];
  let page = null;
  let pageSize = null;
  let paginationSql = '';

  if (pagination) {
    page = pagination.page;
    pageSize = pagination.pageSize;
    paginationSql = 'LIMIT ? OFFSET ?';
    parameters.push(pageSize, (page - 1) * pageSize);
  }

  const [rows] = await pool.execute(
    `${CATEGORY_SELECT} ${where}
     GROUP BY c.category_id
     ORDER BY c.sort_order, c.category_name
     ${paginationSql}`,
    parameters
  );
  return { rows, total, page, pageSize };
}

export async function findCategoryById(pool, id) {
  const [rows] = await pool.execute(
    `${CATEGORY_SELECT}
     WHERE c.category_id = ?
     GROUP BY c.category_id
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function listProducts(pool, filters, pagination) {
  const conditions = [];
  const values = [];
  if (filters.search) {
    conditions.push('(p.product_name LIKE ? OR p.description LIKE ?)');
    values.push(`%${filters.search}%`, `%${filters.search}%`);
  }
  if (filters.categoryId) {
    conditions.push('p.category_id = ?');
    values.push(filters.categoryId);
  }
  if (filters.availabilityStatus) {
    conditions.push('p.availability_status = ?');
    values.push(filters.availabilityStatus);
  }
  if (filters.featured) conditions.push('p.featured = TRUE');
  if (filters.priceMin !== undefined) {
    conditions.push('p.price >= ?');
    values.push(filters.priceMin);
  }
  if (filters.priceMax !== undefined) {
    conditions.push('p.price <= ?');
    values.push(filters.priceMax);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM cake_products p ${where}`,
    values
  );
  const total = Number(countRows[0].total);
  const [rows] = await pool.execute(
    `${PRODUCT_SELECT} ${where}
     ORDER BY p.date_added DESC, p.product_id DESC
     LIMIT ? OFFSET ?`,
    [...values, pagination.pageSize, (pagination.page - 1) * pagination.pageSize]
  );
  return { rows, total };
}

export async function findProductById(pool, id) {
  const [rows] = await pool.execute(`${PRODUCT_SELECT} WHERE p.product_id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function listFeaturedProducts(pool, limit) {
  const [rows] = await pool.execute(
    `${PRODUCT_SELECT}
     WHERE p.featured = TRUE
     ORDER BY p.date_added DESC, p.product_id DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

export async function listNewArrivals(pool, limit) {
  const [rows] = await pool.execute(
    `${PRODUCT_SELECT}
     ORDER BY p.date_added DESC, p.product_id DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

export async function listBestSellers(pool, limit) {
  const [rows] = await pool.execute(
    `${PRODUCT_SELECT}
     ORDER BY p.featured DESC, p.date_added DESC, p.product_id DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}
