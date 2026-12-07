import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedClientOrigins, isAllowedClientOrigin } from '../src/corsPolicy.js';

test('allows the supported localhost origins during development', () => {
  const origins = getAllowedClientOrigins({ clientOrigin: 'http://localhost:5173' });

  assert.equal(isAllowedClientOrigin('http://localhost:5174', origins), true);
  assert.equal(isAllowedClientOrigin('http://127.0.0.1:5173', origins), true);
});

test('uses only explicitly configured origins in production', () => {
  const origins = getAllowedClientOrigins({
    clientOrigin: 'https://shop.example, https://admin.example',
    nodeEnv: 'production',
  });

  assert.equal(isAllowedClientOrigin('https://shop.example', origins), true);
  assert.equal(isAllowedClientOrigin('http://localhost:5174', origins), false);
  assert.equal(isAllowedClientOrigin(undefined, origins), true);
});
