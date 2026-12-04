CREATE TABLE IF NOT EXISTS pickup_schedules (
  pickup_schedule_id VARCHAR(100) NOT NULL,
  preferred_date DATE NOT NULL,
  preferred_time VARCHAR(11) NOT NULL,
  availability_flag BOOLEAN NOT NULL DEFAULT TRUE,
  notes VARCHAR(500) NOT NULL DEFAULT '',
  max_orders INT UNSIGNED NOT NULL DEFAULT 5,
  current_orders INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (pickup_schedule_id),
  UNIQUE KEY uq_pickup_schedules_date_time (preferred_date, preferred_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  order_id VARCHAR(100) NOT NULL,
  customer_id VARCHAR(64) NOT NULL,
  pickup_schedule_id VARCHAR(100) NULL,
  order_date DATETIME(3) NOT NULL,
  status_name VARCHAR(32) NOT NULL DEFAULT 'Pending',
  payment_method VARCHAR(40) NULL,
  payment_status VARCHAR(24) NOT NULL DEFAULT 'Pending',
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  promo_code VARCHAR(100) NULL,
  customer_name VARCHAR(201) NOT NULL DEFAULT '',
  customer_email VARCHAR(255) NULL,
  customer_phone VARCHAR(30) NULL,
  remarks TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (order_id),
  KEY idx_orders_customer_date (customer_id, order_date),
  KEY idx_orders_status_date (status_name, order_date),
  KEY idx_orders_pickup_schedule (pickup_schedule_id),
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_orders_pickup_schedule
    FOREIGN KEY (pickup_schedule_id) REFERENCES pickup_schedules(pickup_schedule_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  order_item_id VARCHAR(150) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  product_id VARCHAR(64) NULL,
  product_name_snapshot VARCHAR(200) NOT NULL,
  image_reference_snapshot MEDIUMTEXT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price_at_order DECIMAL(12,2) NOT NULL,
  line_total DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (order_item_id),
  KEY idx_order_items_order (order_id),
  KEY idx_order_items_product (product_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES cake_products(product_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_status_history (
  history_id VARCHAR(150) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  status_name VARCHAR(32) NOT NULL,
  changed_at DATETIME(3) NOT NULL,
  note VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (history_id),
  KEY idx_order_status_history_order_date (order_id, changed_at),
  CONSTRAINT fk_order_status_history_order
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  payment_id VARCHAR(100) NOT NULL,
  order_id VARCHAR(100) NOT NULL,
  customer_id VARCHAR(64) NULL,
  order_number VARCHAR(100) NOT NULL,
  customer_name VARCHAR(201) NOT NULL DEFAULT '',
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'PHP',
  method VARCHAR(40) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'Pending',
  transaction_id VARCHAR(255) NULL,
  paid_at DATETIME(3) NULL,
  refunded_amount DECIMAL(12,2) NULL,
  refunded_at DATETIME(3) NULL,
  refund_reason VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (payment_id),
  KEY idx_payments_order (order_id),
  KEY idx_payments_customer (customer_id),
  KEY idx_payments_status_created (status, created_at),
  CONSTRAINT fk_payments_order
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payments_customer
    FOREIGN KEY (customer_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
