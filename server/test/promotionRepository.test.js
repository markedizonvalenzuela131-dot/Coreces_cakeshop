import test from 'node:test';
import assert from 'node:assert/strict';
import { reservePromotionUsage } from '../src/repositories/promotionRepository.js';

const now = '2026-12-05T00:00:00.000Z';

const promotionRow = {
  promotion_id: 'promo-1',
  code: 'CAKE10',
  name: 'Ten percent',
  description: '',
  promotion_type: 'percentage',
  promotion_value: 10,
  min_order_amount: 0,
  max_discount_amount: null,
  usage_count: 2,
  usage_limit: 3,
  starts_at: '2026-01-01T00:00:00.000Z',
  ends_at: '2027-01-01T00:00:00.000Z',
  status: 'active',
  is_stackable: false,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

function createConnection(row = promotionRow) {
  const calls = [];
  return {
    calls,
    async execute(sql, params) {
      calls.push({ sql, params });
      if (sql.includes('FROM promotions') && sql.includes('WHERE code')) return [[row]];
      if (sql.includes('FROM promotions') && sql.includes('WHERE promotion_id')) return [[row]];
      if (sql.includes('FROM promotion_category_rules')) return [[]];
      if (sql.includes('FROM promotion_product_rules')) return [[]];
      if (sql.includes('FROM promotion_customer_segments')) return [[]];
      return [{ affectedRows: 1 }];
    },
  };
}

test('reserves one promotion use while the usage limit has capacity', async () => {
  const connection = createConnection();

  const result = await reservePromotionUsage(connection, 'CAKE10', now);

  assert.equal(result.reserved, true);
  assert.equal(result.promotion.usageCount, 3);
  assert.equal(connection.calls.length, 6);
  assert.deepEqual(connection.calls[5].params, ['promo-1']);
  assert.match(connection.calls[5].sql, /UPDATE promotions SET usage_count = usage_count \+ 1/);
});

test('does not increment a promotion that has reached its usage limit', async () => {
  const connection = createConnection({ ...promotionRow, usage_count: 3 });

  const result = await reservePromotionUsage(connection, 'CAKE10', now);

  assert.deepEqual(result, { reserved: false, reason: 'limit' });
  assert.equal(connection.calls.length, 5);
});

test('reports when the active promotion record is no longer available', async () => {
  const connection = {
    calls: 0,
    async execute() {
      this.calls += 1;
      return [[]];
    },
  };

  const result = await reservePromotionUsage(connection, 'CAKE10', now);

  assert.deepEqual(result, { reserved: false, reason: 'unavailable' });
  assert.equal(connection.calls, 1);
});
