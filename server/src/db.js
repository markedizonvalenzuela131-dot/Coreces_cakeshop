import mysql from 'mysql2/promise';

const required = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missing = required.filter(key => !process.env[key]);

if (missing.length) {
  throw new Error(`Missing database configuration: ${missing.join(', ')}. Copy server/.env.example to server/.env and fill it in.`);
}

// Parse pool configuration from environment variables with sensible defaults
const connectionLimit = Number(process.env.DB_POOL_CONNECTION_LIMIT) || 10;
const queueLimit = Number(process.env.DB_POOL_QUEUE_LIMIT) || 100;
const connectTimeout = Number(process.env.DB_POOL_CONNECT_TIMEOUT) || 10000; // 10 seconds
const idleTimeout = Number(process.env.DB_POOL_IDLE_TIMEOUT) || 60000; // 60 seconds
const enableKeepAlive = process.env.DB_POOL_KEEP_ALIVE !== 'false';

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit,
  queueLimit,
  connectTimeout,
  idleTimeout,
  enableKeepAlive,
  decimalNumbers: true,
  charset: 'utf8mb4',
  // Enable named placeholders (e.g., :param instead of ?)
  namedPlaceholders: true,
  // Support for BigInt (MySQL 8+)
  supportBigNumbers: true,
  bigNumberStrings: false,
  // Date handling
  dateStrings: ['DATE'],
  // Enable multiple statements (disabled by default for security)
  multipleStatements: false,
  // Type casting for better type safety
  typeCast: (field, next) => {
    // Convert TINYINT(1) to boolean
    if (field.type === 'TINY' && field.length === 1) {
      return field.string() === '1';
    }
    // Convert DATETIME/TIMESTAMP to ISO strings
    if (field.type === 'DATETIME' || field.type === 'TIMESTAMP') {
      const dateStr = field.string();
      return dateStr ? new Date(dateStr).toISOString() : null;
    }
    return next();
  },
});

// Health check function for connection validation
export async function checkPoolHealth() {
  try {
    await pool.query('SELECT 1');
    return { healthy: true };
  } catch (error) {
    return { healthy: false, error: error.message };
  }
}

// Graceful shutdown handler
export async function closePool() {
  await pool.end();
}