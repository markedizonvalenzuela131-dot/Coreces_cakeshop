import test from 'node:test';
import assert from 'node:assert/strict';
import { toSqlDateTime } from '../src/dateTime.js';

test('formats ISO timestamps as MySQL DATETIME values with milliseconds', () => {
  assert.equal(
    toSqlDateTime(new Date('2026-12-07T18:04:35.351Z')),
    '2026-12-07 18:04:35.351'
  );
});

test('rejects invalid dates before they reach a database query', () => {
  assert.throws(() => toSqlDateTime(new Date('invalid')), {
    name: 'TypeError',
    message: 'A valid Date is required.',
  });
});
