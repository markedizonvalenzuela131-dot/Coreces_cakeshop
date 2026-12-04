import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertInventoryArchiveColumnAbsent,
  assertRelationalDomainTablesAbsent,
  assertRelationalOrderTablesAbsent,
} from '../src/migrate.js';

test('allows the relational migration when no target tables exist', async () => {
  let called = false;
  await assertRelationalOrderTablesAbsent({
    async execute(sql, params) {
      called = true;
      assert.match(sql, /information_schema\.tables/);
      assert.deepEqual(params, [
        'pickup_schedules',
        'orders',
        'order_items',
        'order_status_history',
        'payments',
      ]);
      return [[]];
    },
  });
  assert.equal(called, true);
});

test('blocks the relational migration if a target table already exists', async () => {
  await assert.rejects(
    assertRelationalOrderTablesAbsent({
      async execute() {
        return [[{ TABLE_NAME: 'orders' }]];
      },
    }),
    /existing target tables: orders/
  );
});

test('blocks domain migration when a target table or order promotion column exists', async () => {
  let call = 0;
  await assert.rejects(
    assertRelationalDomainTablesAbsent({
      async execute() {
        call += 1;
        return call === 1
          ? [[{ TABLE_NAME: 'inventory_items' }]]
          : [[{ COLUMN_NAME: 'promotion_id' }]];
      },
    }),
    /existing targets: inventory_items, orders\.promotion_id/
  );
});

test('allows inventory archive migration after the base inventory table exists', async () => {
  let call = 0;
  await assertInventoryArchiveColumnAbsent({
    async execute(sql) {
      call += 1;
      assert.match(sql, /information_schema\./);
      return call === 1 ? [[{ TABLE_NAME: 'inventory_items' }]] : [[]];
    },
  });
  assert.equal(call, 2);
});

test('blocks inventory archive migration if its target column already exists', async () => {
  let call = 0;
  await assert.rejects(
    assertInventoryArchiveColumnAbsent({
      async execute() {
        call += 1;
        return call === 1
          ? [[{ TABLE_NAME: 'inventory_items' }]]
          : [[{ COLUMN_NAME: 'is_archived' }]];
      },
    }),
    /inventory_items\.is_archived already present/
  );
});
