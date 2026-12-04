import 'dotenv/config';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { pool } from './db.js';

const {
  ADMIN_USERNAME,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_NAME,
  ADMIN_ADDRESS,
  ADMIN_CONTACT_NUMBER
} = process.env;

// Check all ADMIN_* variables and categorize as required vs optional
const adminVars = [
  { name: 'ADMIN_USERNAME', value: ADMIN_USERNAME, required: true },
  { name: 'ADMIN_EMAIL', value: ADMIN_EMAIL, required: true },
  { name: 'ADMIN_PASSWORD', value: ADMIN_PASSWORD, required: true },
  { name: 'ADMIN_NAME', value: ADMIN_NAME, required: true },
  { name: 'ADMIN_ADDRESS', value: ADMIN_ADDRESS, required: false },
  { name: 'ADMIN_CONTACT_NUMBER', value: ADMIN_CONTACT_NUMBER, required: false }
];

const missingRequired = adminVars.filter(v => v.required && !v.value).map(v => v.name);
const missingOptional = adminVars.filter(v => !v.required && !v.value).map(v => v.name);

if (missingRequired.length > 0) {
  const msg = `Missing REQUIRED environment variables in server/.env: ${missingRequired.join(', ')}. ` +
    `Please set all required ADMIN_* variables before creating an admin account.`;
  if (missingOptional.length > 0) {
    console.warn(`Optional ADMIN_* variables not set (will use defaults): ${missingOptional.join(', ')}`);
  }
  throw new Error(msg);
}

if (missingOptional.length > 0) {
  console.warn(`Optional ADMIN_* variables not set (will use defaults): ${missingOptional.join(', ')}`);
}

if (ADMIN_PASSWORD && ADMIN_PASSWORD.length < 12) {
  throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
}

try {
  const [existing] = await pool.execute(
    'SELECT user_id FROM users WHERE username = ? OR email = ? LIMIT 1',
    [ADMIN_USERNAME.trim().toLowerCase(), ADMIN_EMAIL.trim().toLowerCase()]
  );
  if (existing[0]) throw new Error('An account already uses that username or email.');
  const [firstName, ...lastParts] = ADMIN_NAME.trim().split(/\s+/);
  const address = ADMIN_ADDRESS?.trim() || 'Admin Address';
  const contactNumber = ADMIN_CONTACT_NUMBER?.trim() || '';
  await pool.execute(
    `INSERT INTO users (user_id, username, email, password_hash, role, first_name, last_name, contact_number, address, account_status)
     VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?, 'Active')`,
    [
      `admin-${crypto.randomUUID()}`,
      ADMIN_USERNAME.trim().toLowerCase(),
      ADMIN_EMAIL.trim().toLowerCase(),
      await bcrypt.hash(ADMIN_PASSWORD, 12),
      firstName,
      lastParts.join(' ') || 'Admin',
      contactNumber,
      address,
    ]
  );
  console.log(`Created admin account "${ADMIN_USERNAME.trim().toLowerCase()}".`);
} catch (error) {
  console.error('Admin account creation failed:', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
