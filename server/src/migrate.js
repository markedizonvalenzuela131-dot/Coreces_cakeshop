import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Strip SQL comments while preserving string literals and backtick identifiers.
 * Returns SQL with comments removed.
 * Handles MySQL-style `-- ` (requires space after) and block comments.
 */
function stripSqlComments(sql) {
  let result = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;
  let prevChar = '';
  let escapeNext = false; // Track if next char is escaped

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const nextChar = sql[i + 1] || '';

    // Handle escape sequences (only when in quotes and not in comments)
    if (!inLineComment && !inBlockComment && (inSingleQuote || inDoubleQuote || inBacktick)) {
      if (escapeNext) {
        escapeNext = false;
      } else if (char === '\\') {
        escapeNext = true;
      }
    }

    // Handle quote toggling (only when not in comments and not escaped)
    if (!inLineComment && !inBlockComment && !escapeNext) {
      if (!inDoubleQuote && !inBacktick && char === "'") {
        inSingleQuote = !inSingleQuote;
      } else if (!inSingleQuote && !inBacktick && char === '"') {
        inDoubleQuote = !inDoubleQuote;
      } else if (!inSingleQuote && !inDoubleQuote && char === '`') {
        inBacktick = !inBacktick;
      }
    }

    // Handle comment start/end (only when not in quotes)
    if (!inSingleQuote && !inDoubleQuote && !inBacktick) {
      if (!inBlockComment && char === '-' && nextChar === '-' && (sql[i + 2] === ' ' || sql[i + 2] === '\n' || sql[i + 2] === '\r' || sql[i + 2] === '\t' || i + 2 >= sql.length)) {
        inLineComment = true;
        continue; // Skip the -- characters
      }
      if (!inLineComment && char === '/' && nextChar === '*') {
        inBlockComment = true;
        continue; // Skip the /* characters
      }
      if (inLineComment && (char === '\n' || char === '\r')) {
        inLineComment = false;
        result += char; // Keep the newline for line structure
        prevChar = char;
        continue;
      }
      if (inBlockComment && char === '*' && nextChar === '/') {
        inBlockComment = false;
        i++; // Skip the / character
        continue;
      }
    }

    // Only add character if not in a comment
    if (!inLineComment && !inBlockComment) {
      result += char;
    }

    prevChar = char;
  }

  return result;
}

/**
 * Robust SQL statement splitter that handles:
 * - Semicolons inside string literals (single/double quoted)
 * - Semicolons inside backtick identifiers
 * - Semicolons in comments (-- and block comments) - comments are stripped first
 * - Multi-line statements
 */
function splitSqlStatements(sql) {
  // First strip comments to avoid issues with semicolons in comments
  const noComments = stripSqlComments(sql);

  // Then split on semicolons not in quotes
  const statements = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let prevChar = '';
  let escapeNext = false;

  for (let i = 0; i < noComments.length; i++) {
    const char = noComments[i];

    // Handle escape sequences
    if (escapeNext) {
      escapeNext = false;
    } else if ((inSingleQuote || inDoubleQuote || inBacktick) && char === '\\') {
      escapeNext = true;
    }

    // Handle quote toggling (not escaped)
    if (!escapeNext) {
      if (!inDoubleQuote && !inBacktick && char === "'") {
        inSingleQuote = !inSingleQuote;
      } else if (!inSingleQuote && !inBacktick && char === '"') {
        inDoubleQuote = !inDoubleQuote;
      } else if (!inSingleQuote && !inDoubleQuote && char === '`') {
        inBacktick = !inBacktick;
      }
    }

    current += char;

    // Statement boundary: semicolon not in quotes
    if (char === ';' && !inSingleQuote && !inDoubleQuote && !inBacktick) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
    }

    prevChar = char;
  }

  // Capture any remaining content
  const trimmed = current.trim();
  if (trimmed.length > 0) {
    statements.push(trimmed);
  }

  return statements;
}

/**
 * Create migration tracking table if it doesn't exist
 */
async function ensureMigrationTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      migration_name VARCHAR(255) NOT NULL UNIQUE,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      execution_time_ms BIGINT NOT NULL DEFAULT 0,
      success BOOLEAN NOT NULL DEFAULT TRUE,
      error_message TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

/**
 * Compute a stable checksum so applied migrations cannot be edited in place.
 */
function computeChecksum(migrationName, content) {
  if (migrationName === '001_initial_schema') {
    let hash = 5381;
    for (let i = 0; i < content.length; i++) {
      hash = ((hash << 5) + hash + content.charCodeAt(i)) | 0;
    }
    return Math.abs(hash).toString(16);
  }
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Return the checksum of a successfully applied migration, if present.
 */
async function getAppliedMigration(name) {
  const [rows] = await pool.query(
    'SELECT checksum FROM schema_migrations WHERE migration_name = ? AND success = TRUE LIMIT 1',
    [name]
  );
  return rows[0] || null;
}

export async function assertRelationalOrderTablesAbsent(database = pool) {
  const tableNames = ['pickup_schedules', 'orders', 'order_items', 'order_status_history', 'payments'];
  const placeholders = tableNames.map(() => '?').join(', ');
  const [rows] = await database.execute(
    `SELECT TABLE_NAME
     FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN (${placeholders})`,
    tableNames
  );
  if (rows.length) {
    const existing = rows.map(row => row.TABLE_NAME).join(', ');
    throw new Error(
      `Relational migration preflight found existing target tables: ${existing}. ` +
      'Inspect their schema and data before applying this migration.'
    );
  }
}

export async function assertRelationalDomainTablesAbsent(database = pool) {
  const tableNames = [
    'inventory_items',
    'inventory_movements',
    'promotions',
    'promotion_category_rules',
    'promotion_product_rules',
    'promotion_customer_segments',
    'custom_requests',
    'custom_request_flavors',
    'custom_request_design_references',
    'custom_request_status_history',
    'customer_addresses',
  ];
  const placeholders = tableNames.map(() => '?').join(', ');
  const [tables] = await database.execute(
    `SELECT TABLE_NAME
     FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN (${placeholders})`,
    tableNames
  );
  const [columns] = await database.execute(
    `SELECT COLUMN_NAME
     FROM information_schema.columns
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'orders'
       AND COLUMN_NAME = 'promotion_id'`
  );
  const conflicts = [
    ...tables.map(row => row.TABLE_NAME),
    ...columns.map(() => 'orders.promotion_id'),
  ];
  if (conflicts.length) {
    throw new Error(
      `Relational domain migration preflight found existing targets: ${conflicts.join(', ')}. ` +
      'Inspect their schema and data before applying this migration.'
    );
  }
}

export async function assertInventoryArchiveColumnAbsent(database = pool) {
  const [tables] = await database.execute(
    `SELECT TABLE_NAME FROM information_schema.tables
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'inventory_items'`
  );
  if (!tables.length) {
    throw new Error('Inventory archive migration requires migration 003 to create inventory_items first.');
  }
  const [columns] = await database.execute(
    `SELECT COLUMN_NAME FROM information_schema.columns
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'inventory_items'
       AND COLUMN_NAME = 'is_archived'`
  );
  if (columns.length) {
    throw new Error(
      'Inventory archive migration found inventory_items.is_archived already present. ' +
      'Inspect the existing schema before applying this migration.'
    );
  }
}

/**
 * Record migration result atomically using INSERT ... ON DUPLICATE KEY
 * Preserves original applied_at timestamp on re-runs
 */
async function recordMigration(name, checksum, success, executionTimeMs, errorMessage = null) {
  await pool.query(
    `INSERT INTO schema_migrations (migration_name, checksum, execution_time_ms, success, error_message)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       checksum = VALUES(checksum),
       execution_time_ms = VALUES(execution_time_ms),
       success = VALUES(success),
       error_message = VALUES(error_message)
       -- applied_at intentionally NOT updated to preserve original timestamp`,
    [name, checksum, executionTimeMs, success, errorMessage]
  );
}

/**
 * Sanitize SQL statement for logging (remove potential sensitive data)
 */
function sanitizeSqlForLog(sql) {
  // Truncate and mask potential sensitive patterns
  let sanitized = sql.substring(0, 100).replace(/\s+/g, ' ');
  // Mask common sensitive patterns
  sanitized = sanitized.replace(/(password|secret|token|key)\s*[=:]\s*\S+/gi, '$1=***');
  return sanitized;
}

/**
 * Execute a migration file. MySQL DDL may implicitly commit, so migrations
 * must be idempotent and are not represented as atomic transactions.
 */
async function runMigration(migrationName, sqlContent) {
  const checksum = computeChecksum(migrationName, sqlContent);

  const appliedMigration = await getAppliedMigration(migrationName);
  if (appliedMigration) {
    if (appliedMigration.checksum !== checksum) {
      throw new Error(`Applied migration "${migrationName}" has changed. Add a new migration instead of editing it.`);
    }
    console.log(`⏭  Skipping "${migrationName}" (already applied)`);
    return { skipped: true };
  }
  if (migrationName === '002_relational_orders') {
    await assertRelationalOrderTablesAbsent();
  }
  if (migrationName === '003_relational_domain_tables') {
    await assertRelationalDomainTablesAbsent();
  }
  if (migrationName === '004_inventory_archive') {
    await assertInventoryArchiveColumnAbsent();
  }

  console.log(`▶ Running migration: ${migrationName}`);
  const startTime = Date.now();

  try {
    const statements = splitSqlStatements(sqlContent);
    const connection = await pool.getConnection();
    try {
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i];
        if (!statement.trim()) continue;

        try {
          await connection.query(statement);
        } catch (stmtError) {
          // Add context to error (sanitized)
          const preview = sanitizeSqlForLog(statement);
          throw new Error(`Statement ${i + 1}/${statements.length} failed (${preview}...): ${stmtError.message}`);
        }
      }
    } finally {
      connection.release();
    }

    const executionTimeMs = Date.now() - startTime;
    await recordMigration(migrationName, checksum, true, executionTimeMs);
    console.log(`✓ Completed "${migrationName}" in ${executionTimeMs}ms`);
    return { skipped: false, executionTimeMs };
  } catch (error) {
    const executionTimeMs = Date.now() - startTime;
    await recordMigration(migrationName, checksum, false, executionTimeMs, error.message);
    throw error;
  }
}

/**
 * Idempotent compatibility adjustments for databases created before images
 * was added. MySQL DDL is not transactionally rolled back.
 * These handle columns that may have been added after initial schema
 */
async function applyPostMigrations() {
  console.log('🔧 Applying post-migration adjustments...');

  const connection = await pool.getConnection();
  try {
    // Ensure images column exists (for older databases)
    const [productColumns] = await connection.query('SHOW COLUMNS FROM cake_products');
    if (!productColumns.some(col => col.Field === 'images')) {
      await connection.query('ALTER TABLE cake_products ADD COLUMN images JSON NULL AFTER image_reference');
      console.log('  ✓ Added images column to cake_products');
    }

    // Ensure image_reference is MEDIUMTEXT (case-insensitive check)
    const imageRefColumn = productColumns.find(col => col.Field === 'image_reference');
    if (imageRefColumn && imageRefColumn.Type.toLowerCase() !== 'mediumtext') {
      await connection.query('ALTER TABLE cake_products MODIFY image_reference MEDIUMTEXT NOT NULL');
      console.log('  ✓ Updated image_reference to MEDIUMTEXT');
    }
  } finally {
    connection.release();
  }
}

/**
 * Main migration runner
 */
async function runMigrations() {
  try {
    await ensureMigrationTable();
    console.log('📋 Migration table ready');

    // Resolve schema.sql path robustly (works regardless of working directory)
    const schemaPath = resolve(__dirname, '../schema.sql');

    // Validate schema file exists
    try {
      await stat(schemaPath);
    } catch {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }

    const schemaContent = await readFile(schemaPath, 'utf8');
    await runMigration('001_initial_schema', schemaContent);

    // Apply post-migration adjustments
    await applyPostMigrations();

    const migrationsPath = resolve(__dirname, '../migrations');
    const migrationFiles = (await readdir(migrationsPath))
      .filter(file => file.endsWith('.sql'))
      .sort();
    for (const migrationFile of migrationFiles) {
      const migrationName = migrationFile.slice(0, -4);
      const migrationContent = await readFile(resolve(migrationsPath, migrationFile), 'utf8');
      await runMigration(migrationName, migrationContent);
    }

    console.log('✅ All migrations completed successfully');
    console.log(`Database schema ready: ${process.env.DB_NAME}`);
  } catch (error) {
    console.error('❌ Database migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    // Note: Don't close pool here - let caller manage lifecycle for reusability (tests, etc.)
    // await pool.end();
  }
}

// Only run if executed directly (not imported)
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runMigrations()
    .finally(() => pool.end())
    .catch(error => {
      console.error('❌ Failed to close the migration database pool:', error.message);
      process.exitCode = 1;
    });
}

export { runMigrations, applyPostMigrations, ensureMigrationTable };