# CorecesCake database guide

## Overview

The React application calls the Express API; browser code must never connect to
MySQL or contain database credentials. The backend uses `mysql2/promise` and a
connection pool configured in `src/db.js`.

The current API's source-of-truth data model is in `schema.sql`:

- `users`: customer and administrator accounts distinguished by `role`.
- `cake_categories`: product categories.
- `cake_products`: products, with a foreign key to `cake_categories`.
- `app_records`: JSON-backed collections for carts, favorites, settings, and
  other collections not yet relationally migrated. Legacy records from migrated
  domains remain here as a retained backfill source.
- `schema_migrations`: created by the migration runner to track applied
  migrations.

The `002_relational_orders` migration adds relational tables for pickup
schedules, orders, items, status history, and payments. Migration 003 adds
inventory, promotions and eligibility rules, custom requests and children,
customer addresses, and `orders.promotion_id`. Migration 004 adds the
soft-archive flag used to retain inventory movement history when an item is
removed from the active list.

The API now reads and writes these domains through their relational tables:
checkout, order history/status, payments, pickup schedules, inventory and
movement ledger, promotions and rules, custom requests and status history,
and per-customer saved addresses. Legacy JSON records are retained and are
not deleted by migration or backfill. `customer_addresses` has no server-side
legacy source; an authenticated customer profile imports that browser's saved
addresses once after the new API is available.

## Configuration and accounts

Use the same database name in Workbench and `server/.env`:

```text
DB_NAME=corecescake
DB_HOST=localhost
DB_PORT=3306
DB_USER=corecescake_app
DB_PASSWORD=<private password>
```

Keep credentials in `server/.env`; never put them in Vite variables or source
control. The app account should have only `SELECT`, `INSERT`, `UPDATE`, and
`DELETE` privileges on the application database. Use a separate migration
account with the schema privileges needed by the migration runner, and switch
`DB_USER` to that account only while running migrations. Do not use the MySQL
`root` account for the API.

The API pool defaults to 10 connections and reads optional pool limits from
environment variables. Multiple statements are disabled. The backend binds
values through prepared statements; SQL identifiers are static or selected
from fixed allowlists.

## Table and relationship reference

The baseline tables and their column types are declared in `schema.sql`:

| Table | Columns (`*` = primary key) | Constraints and indexes |
|---|---|---|
| `users` | `user_id*` VARCHAR(64), `username` VARCHAR(50), `email` VARCHAR(255), `password_hash` VARCHAR(255), `role` ENUM, `first_name`/`last_name` VARCHAR(100), `contact_number` VARCHAR(30), `address` TEXT, `account_status` ENUM, `created_at`/`updated_at` TIMESTAMP | Unique `username` and `email` |
| `cake_categories` | `category_id*` VARCHAR(64), `category_name` VARCHAR(120), `description` TEXT, `sort_order` INT, `image_url` VARCHAR(500), `is_active` BOOLEAN, `created_at`/`updated_at` TIMESTAMP | Unique `category_name` |
| `cake_products` | `product_id*` VARCHAR(64), `category_id` VARCHAR(64), `product_name` VARCHAR(200), `description` TEXT, `price` DECIMAL(12,2), `availability_status` VARCHAR(24), `image_reference` MEDIUMTEXT, `images` JSON, `featured` BOOLEAN, `slug` VARCHAR(220), `meta_title` VARCHAR(220), `meta_description` TEXT, `date_added`/`last_updated` TIMESTAMP | `category_id` references `cake_categories`; indexes on category, availability, and featured |
| `app_records` | `collection_name*` VARCHAR(48), `record_id*` VARCHAR(100), `owner_id` VARCHAR(64), `record_data` JSON, `updated_at` TIMESTAMP | Composite primary key; `owner_id` references `users`; index on `(collection_name, owner_id)` |

The additive tables are defined in `migrations/002_relational_orders.sql`:

| Table | Columns (`*` = primary key) | Constraints and indexes |
|---|---|---|
| `pickup_schedules` | `pickup_schedule_id*` VARCHAR(100), `preferred_date` DATE, `preferred_time` VARCHAR(11), `availability_flag` BOOLEAN, `notes` VARCHAR(500), `max_orders`/`current_orders` INT UNSIGNED, `created_at`/`updated_at` DATETIME(3) | Unique `(preferred_date, preferred_time)` |
| `orders` | `order_id*` VARCHAR(100), `customer_id` VARCHAR(64), `pickup_schedule_id` VARCHAR(100), `order_date` DATETIME(3), `status_name` VARCHAR(32), `payment_method` VARCHAR(40), `payment_status` VARCHAR(24), `subtotal`/`discount_amount`/`total_amount` DECIMAL(12,2), `promo_code` VARCHAR(100), `customer_name` VARCHAR(201), `customer_email` VARCHAR(255), `customer_phone` VARCHAR(30), `remarks` TEXT, `created_at`/`updated_at` DATETIME(3) | Customer FK to `users` (delete restricted); pickup FK (delete sets null); indexes on `(customer_id, order_date)`, `(status_name, order_date)`, and `pickup_schedule_id` |
| `order_items` | `order_item_id*` VARCHAR(150), `order_id` VARCHAR(100), `product_id` VARCHAR(64), `product_name_snapshot` VARCHAR(200), `image_reference_snapshot` MEDIUMTEXT, `quantity` INT UNSIGNED, `unit_price_at_order`/`line_total` DECIMAL(12,2) | Order FK (delete cascades); product FK (delete sets null); indexes on `order_id` and `product_id` |
| `order_status_history` | `history_id*` VARCHAR(150), `order_id` VARCHAR(100), `status_name` VARCHAR(32), `changed_at` DATETIME(3), `note` VARCHAR(500) | Order FK (delete cascades); index on `(order_id, changed_at)` |
| `payments` | `payment_id*` VARCHAR(100), `order_id` VARCHAR(100), `customer_id` VARCHAR(64), `order_number` VARCHAR(100), `customer_name` VARCHAR(201), `amount` DECIMAL(12,2), `currency` CHAR(3), `method` VARCHAR(40), `status` VARCHAR(24), `transaction_id` VARCHAR(255), `paid_at`/`refunded_at` DATETIME(3), `refunded_amount` DECIMAL(12,2), `refund_reason` VARCHAR(500), `created_at`/`updated_at` DATETIME(3) | Order FK (delete restricted); optional customer FK (delete sets null); indexes on order, customer, and `(status, created_at)` |

The domain tables are defined in `migrations/003_relational_domain_tables.sql`:

| Table | Purpose and non-duplicated data |
|---|---|
| `inventory_items` | `inventory_id` PK, optional `product_reference`, `item_name`, `category_name`, `reserved_stock`, `reorder_level`, `max_stock_level`, `unit_cost`, `is_discontinued`, timestamps. No FK to `cake_products`: the UI permits free-text stock items and generates product references that are not reliably catalog IDs. Current and available stock are derived, not stored. |
| `inventory_movements` | `movement_id` PK, `inventory_id` FK, signed `quantity_delta`, `movement_type`, `reason`, optional `actor_user_id` FK, and `created_at`. On-hand stock is `SUM(quantity_delta)` per item; latest restock time is derived from movements. No separate current-stock or history-copy table is added. |
| `promotions` | `promotion_id` PK, unique `code`, `name`, `description`, `promotion_type`, `promotion_value`, `min_order_amount`, optional `max_discount_amount` and `usage_limit`, `usage_count`, start/end timestamps, `status`, `is_stackable`, and timestamps. The usage counter is retained for legacy totals and transactional limit checks. |
| `promotion_category_rules`, `promotion_product_rules` | Composite PKs `(promotion_id, category_id)` and `(promotion_id, product_id)`; each side has an FK. |
| `promotion_customer_segments` | Composite PK `(promotion_id, customer_segment)`; promotion FK and one row per allowed segment. |
| `custom_requests` | `request_id` PK, `customer_id` FK, request-specific contact name/email/phone, occasion, description, preferred date, optional budget range, current status, quote, admin notes, and timestamps. Contact details are snapshots because the request form permits contact information distinct from the account profile. |
| `custom_request_flavors`, `custom_request_design_references` | Composite PKs `(request_id, ordinal_position)`; FK to the request and one flavor or reference value per row, preserving order without arrays in the parent row. Reference values use MEDIUMTEXT to accommodate the data-URL images accepted by the current request form. |
| `custom_request_status_history` | Auto-increment `status_event_id` PK, request FK, status, optional `changed_by` user FK, note, and timestamp. The legacy API does not record status history, so it has no existing history to import. |
| `customer_addresses` | `address_id` PK, `user_id` FK to `users` (deletion restricted), label/type, recipient name/phone, street, city, province, ZIP, `is_default`, generated `default_user_id`, and timestamps. A unique index on the generated column permits at most one default per user. This is separate from the single profile address in `users`; existing browser-local addresses are not migrated by this DDL. |

No separate promotion-redemption table is added: an order already stores its
discount and applied code, and `orders.promotion_id` links it to the promotion.
The code remains on the order as a historical snapshot. Usage count is kept as
a controlled counter because older stored totals may not be reconstructable
from available order rows.

Conceptual relationships:

```text
users 1 --- * orders 1 --- * order_items * --- 1 cake_products * --- 1 cake_categories
                    |             |
                    |             +--- product snapshot remains if product is removed
                    +--- * payments
                    +--- 0..1 pickup_schedules
                    +--- * order_status_history
```

The additional relationships are:

```text
users 1 --- * customer_addresses
users 1 --- * custom_requests 1 --- * custom_request_flavors
                              |     +--- * custom_request_design_references
                              |     +--- * custom_request_status_history
                              +--- 0..* orders
inventory_items 1 --- * inventory_movements * --- 0..1 users (actor)
promotions 1 --- * orders
promotions * --- * cake_categories (promotion_category_rules)
promotions * --- * cake_products (promotion_product_rules)
promotions 1 --- * promotion_customer_segments
```

Migration 003 adds nullable `orders.promotion_id` as the promotion FK. The
existing `promo_code` remains only as an order-time snapshot.

The order-table indexes target likely access paths: customer order history,
admin status/date filtering, foreign-key lookups, schedule-slot uniqueness,
payment/order lookup, and chronological status history. They belong to the
staged relational schema; no claim is made that they improve the current
`app_records` API. Existing product indexes cover category, availability, and
featured filters. Do not add a product/date or full-text index until a
representative MySQL `EXPLAIN` and workload justify it; the current wildcard
name/description search is not made index-efficient by ordinary B-tree indexes.

No separate `admins` or `customers` table is needed by the current API; both
roles are represented in `users`. No notifications table is recommended
because the current notification preferences/history are browser-local and no
backend notification persistence workflow was found.

## Query and migration organization

- `src/server.js`: API routes and domain-specific write operations.
- `src/repositories/catalogRepository.js`: parameterized category and product
  read queries, including filtered result counts and SQL-level pagination.
- `src/repositories/relationalDomainRepository.js`: relational API adapters,
  mapping normalized table rows to existing UI payload shapes, and
  transaction-scoped domain writes.
- `src/repositories/promotionRepository.js`: compatibility export for
  transaction-scoped promotion usage reservation.
- `src/services/promotionService.js`: order-time promotion discount calculation.
- `src/db.js`: pool configuration and health check.
- `src/migrate.js`: applies `schema.sql` as the initial migration, then sorted
  `migrations/*.sql` files. Applied migrations are checksum-verified; add a new
  numbered migration instead of editing an applied one.
- `src/backfill-relational.js`: dry-run-first conversion for legacy JSON
  schedules, orders, payments, inventory, promotions, and custom requests.
  Inventory starts with one ledger opening-balance movement; later stock
changes create movements. For custom requests with missing contact snapshots,
the linked user's profile supplies the missing name, email, or phone.
Browser-only saved addresses are imported by the profile page after API
cutover.
- `src/seed.js` and `src/create-admin.js`: development seed and administrator
  creation.

MySQL DDL may implicitly commit, so schema migrations are not guaranteed to be
atomic. Migration DDL should be idempotent and failures should be reviewed
before rerunning. The migration runner does not delete tables or source records.
Before applying `002_relational_orders`, the runner refuses to proceed if any
target table name already exists. Review the existing table definitions and
data manually before resolving that preflight; do not rename, drop, or replace
tables just to get past it. The same guard checks migration 003's new table
names and the `orders.promotion_id` column.

## Migration and backfill procedure

1. Verify the target database and application version.
2. Take and verify a database backup.
3. From the project root, use the migration account and run
   `npm.cmd run db:migrate`.
4. With the API still stopped, run `npm.cmd run db:backfill` for a read-only
   dry run. The script verifies required migrations are recorded as applied,
   reports counts, and stops on invalid or conflicting records without
   printing record contents.
5. Resolve all reported issues and repeat the dry run. Saved addresses are
   not included in this server-side backfill.
6. Only after a verified backup and explicit approval, run the backfill with
   `--apply`:

   ```powershell
   npm.cmd --prefix server run backfill -- --apply
   ```

The backfill writes within a transaction and retains all `app_records`.
Existing relational IDs are skipped on reruns, making a completed backfill
repeatable. Resolve dry-run errors before starting the API build that uses the
relational source of truth. Do not remove legacy records until separately
verified retention and rollback requirements are met.

## Backup and restore

In MySQL Workbench, use **Server > Data Export** to export the `corecescake`
schema and **Server > Data Import** to restore it into a verified target
database. Keep backups encrypted and access-controlled.

With the MySQL command-line tools, a database administrator can also use:

```text
mysqldump --single-transaction --routines --triggers -u backup_user -p corecescake > corecescake_backup.sql
mysql -u restore_user -p corecescake < corecescake_backup.sql
```

On Windows PowerShell, run commands that use shell redirection through
`cmd.exe`, or use Workbench's export/import wizard. Verify the dump file exists
and has a nonzero size before considering the backup complete. Test restores
to a separate database; never restore over production without explicit
approval.

## Validation

Run API unit tests with `npm.cmd --prefix server test` and the frontend build
with `npm.cmd run build`. Database connectivity and `EXPLAIN` require a
configured, authorized MySQL instance and are not performed as part of static
source validation.
