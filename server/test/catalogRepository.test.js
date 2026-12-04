import test from 'node:test';
import assert from 'node:assert/strict';
import {
  listCategories,
  listProducts,
} from '../src/repositories/catalogRepository.js';

test('paginates active categories in SQL and reports the full result count', async () => {
  const calls = [];
  const pool = {
    async execute(sql, params) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT COUNT(*)')) return [[{ total: 14 }]];
      return [[{ category_id: 'cat-1', category_name: 'Cakes', product_count: 2 }]];
    },
  };

  const result = await listCategories(pool, { page: 2, pageSize: 5 });

  assert.equal(result.total, 14);
  assert.equal(result.rows.length, 1);
  assert.match(calls[1].sql, /WHERE c\.is_active = TRUE/);
  assert.match(calls[1].sql, /LIMIT \? OFFSET \?/);
  assert.deepEqual(calls[1].params, [5, 5]);
});

test('filters and paginates products using bound values and a minimal column selection', async () => {
  const calls = [];
  const pool = {
    async execute(sql, params) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT COUNT(*)')) return [[{ total: 8 }]];
      return [[{ product_id: 'prod-1' }]];
    },
  };

  const result = await listProducts(pool, {
    search: 'chocolate',
    categoryId: 'cat-1',
    availabilityStatus: 'Available',
    featured: true,
    priceMin: 100,
    priceMax: 500,
  }, { page: 2, pageSize: 3 });

  assert.equal(result.total, 8);
  assert.match(calls[0].sql, /p\.featured = TRUE/);
  assert.deepEqual(calls[0].params, ['%chocolate%', '%chocolate%', 'cat-1', 'Available', 100, 500]);
  assert.match(calls[1].sql, /ORDER BY p\.date_added DESC, p\.product_id DESC/);
  assert.match(calls[1].sql, /LIMIT \? OFFSET \?/);
  assert.doesNotMatch(calls[1].sql, /SELECT p\.\*/);
  assert.deepEqual(calls[1].params, ['%chocolate%', '%chocolate%', 'cat-1', 'Available', 100, 500, 3, 3]);
});
