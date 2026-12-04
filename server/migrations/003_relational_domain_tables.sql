CREATE TABLE IF NOT EXISTS inventory_items (
  inventory_id VARCHAR(100) NOT NULL,
  product_reference VARCHAR(100) NULL,
  item_name VARCHAR(200) NOT NULL,
  category_name VARCHAR(120) NOT NULL DEFAULT '',
  reserved_stock INT UNSIGNED NOT NULL DEFAULT 0,
  reorder_level INT UNSIGNED NOT NULL DEFAULT 0,
  max_stock_level INT UNSIGNED NOT NULL DEFAULT 0,
  unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  is_discontinued BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (inventory_id),
  KEY idx_inventory_items_category (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_movements (
  movement_id VARCHAR(100) NOT NULL,
  inventory_id VARCHAR(100) NOT NULL,
  quantity_delta INT NOT NULL,
  movement_type VARCHAR(24) NOT NULL,
  reason TEXT NULL,
  actor_user_id VARCHAR(64) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (movement_id),
  KEY idx_inventory_movements_item_date (inventory_id, created_at),
  KEY idx_inventory_movements_actor (actor_user_id),
  CONSTRAINT fk_inventory_movements_item
    FOREIGN KEY (inventory_id) REFERENCES inventory_items(inventory_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_inventory_movements_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotions (
  promotion_id VARCHAR(100) NOT NULL,
  code VARCHAR(100) NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  promotion_type VARCHAR(24) NOT NULL,
  promotion_value DECIMAL(12,2) NOT NULL,
  min_order_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  max_discount_amount DECIMAL(12,2) NULL,
  usage_limit INT UNSIGNED NULL,
  usage_count INT UNSIGNED NOT NULL DEFAULT 0,
  starts_at DATETIME(3) NOT NULL,
  ends_at DATETIME(3) NOT NULL,
  status VARCHAR(24) NOT NULL,
  is_stackable BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (promotion_id),
  UNIQUE KEY uq_promotions_code (code),
  KEY idx_promotions_status_dates (status, starts_at, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotion_category_rules (
  promotion_id VARCHAR(100) NOT NULL,
  category_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (promotion_id, category_id),
  KEY idx_promotion_category_rules_category (category_id),
  CONSTRAINT fk_promotion_category_rules_promotion
    FOREIGN KEY (promotion_id) REFERENCES promotions(promotion_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_promotion_category_rules_category
    FOREIGN KEY (category_id) REFERENCES cake_categories(category_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotion_product_rules (
  promotion_id VARCHAR(100) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (promotion_id, product_id),
  KEY idx_promotion_product_rules_product (product_id),
  CONSTRAINT fk_promotion_product_rules_promotion
    FOREIGN KEY (promotion_id) REFERENCES promotions(promotion_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_promotion_product_rules_product
    FOREIGN KEY (product_id) REFERENCES cake_products(product_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotion_customer_segments (
  promotion_id VARCHAR(100) NOT NULL,
  customer_segment VARCHAR(24) NOT NULL,
  PRIMARY KEY (promotion_id, customer_segment),
  CONSTRAINT fk_promotion_customer_segments_promotion
    FOREIGN KEY (promotion_id) REFERENCES promotions(promotion_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE orders
  ADD COLUMN promotion_id VARCHAR(100) NULL AFTER customer_id,
  ADD KEY idx_orders_promotion (promotion_id),
  ADD CONSTRAINT fk_orders_promotion
    FOREIGN KEY (promotion_id) REFERENCES promotions(promotion_id)
    ON UPDATE CASCADE ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS custom_requests (
  request_id VARCHAR(100) NOT NULL,
  customer_id VARCHAR(64) NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  occasion VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  preferred_date DATE NOT NULL,
  budget_min DECIMAL(12,2) NULL,
  budget_max DECIMAL(12,2) NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'submitted',
  quoted_price DECIMAL(12,2) NULL,
  admin_notes TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (request_id),
  KEY idx_custom_requests_customer_date (customer_id, created_at),
  KEY idx_custom_requests_status_date (status, created_at),
  CONSTRAINT fk_custom_requests_customer
    FOREIGN KEY (customer_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_request_flavors (
  request_id VARCHAR(100) NOT NULL,
  ordinal_position SMALLINT UNSIGNED NOT NULL,
  flavor VARCHAR(120) NOT NULL,
  PRIMARY KEY (request_id, ordinal_position),
  CONSTRAINT fk_custom_request_flavors_request
    FOREIGN KEY (request_id) REFERENCES custom_requests(request_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_request_design_references (
  request_id VARCHAR(100) NOT NULL,
  ordinal_position SMALLINT UNSIGNED NOT NULL,
  reference_value MEDIUMTEXT NOT NULL,
  PRIMARY KEY (request_id, ordinal_position),
  CONSTRAINT fk_custom_request_design_references_request
    FOREIGN KEY (request_id) REFERENCES custom_requests(request_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_request_status_history (
  status_event_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id VARCHAR(100) NOT NULL,
  status VARCHAR(24) NOT NULL,
  changed_by VARCHAR(64) NULL,
  note VARCHAR(500) NOT NULL DEFAULT '',
  changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (status_event_id),
  KEY idx_custom_request_status_history_request_date (request_id, changed_at),
  KEY idx_custom_request_status_history_actor (changed_by),
  CONSTRAINT fk_custom_request_status_history_request
    FOREIGN KEY (request_id) REFERENCES custom_requests(request_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_custom_request_status_history_actor
    FOREIGN KEY (changed_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_addresses (
  address_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  label VARCHAR(60) NOT NULL,
  address_type VARCHAR(16) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  street TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) NOT NULL,
  zip_code VARCHAR(20) NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  default_user_id VARCHAR(64)
    GENERATED ALWAYS AS (CASE WHEN is_default THEN user_id ELSE NULL END) STORED,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (address_id),
  UNIQUE KEY uq_customer_addresses_default_user (default_user_id),
  KEY idx_customer_addresses_user_created (user_id, created_at),
  CONSTRAINT fk_customer_addresses_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
