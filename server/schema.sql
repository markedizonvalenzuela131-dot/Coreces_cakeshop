CREATE TABLE IF NOT EXISTS users (
  user_id VARCHAR(64) PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  contact_number VARCHAR(30) NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  account_status ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cake_categories (
  category_id VARCHAR(64) PRIMARY KEY,
  category_name VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  image_url VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cake_products (
  product_id VARCHAR(64) PRIMARY KEY,
  category_id VARCHAR(64) NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  availability_status VARCHAR(24) NOT NULL DEFAULT 'Available',
  image_reference MEDIUMTEXT NOT NULL,
  images JSON NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  slug VARCHAR(220) NOT NULL,
  meta_title VARCHAR(220) NOT NULL,
  meta_description TEXT NOT NULL,
  date_added TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cake_products_category
    FOREIGN KEY (category_id) REFERENCES cake_categories(category_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_cake_products_category (category_id),
  INDEX idx_cake_products_availability (availability_status),
  INDEX idx_cake_products_featured (featured)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_records (
  collection_name VARCHAR(48) NOT NULL,
  record_id VARCHAR(100) NOT NULL,
  owner_id VARCHAR(64) NULL,
  record_data JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (collection_name, record_id),
  INDEX idx_app_records_owner (collection_name, owner_id),
  CONSTRAINT fk_app_records_owner
    FOREIGN KEY (owner_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
