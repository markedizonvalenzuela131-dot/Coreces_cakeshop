#!/usr/bin/env node
/**
 * Generate a secure random secret for JWT_SECRET
 * Usage: node src/generate-secret.js
 * Or: npm run generate-secret (after adding to package.json)
 */

import crypto from 'node:crypto';

// Generate a 64-character (512-bit) base64url-encoded secret
// This exceeds the minimum 32-character requirement
const secret = crypto.randomBytes(48).toString('base64url');

console.log('# Generated JWT_SECRET (copy to server/.env)');
console.log(`JWT_SECRET=${secret}`);
console.log('');
console.log('# For convenience, you can also run:');
console.log('# echo "JWT_SECRET=' + secret + '" >> server/.env');