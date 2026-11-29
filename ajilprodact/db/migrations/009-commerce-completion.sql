SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS discount_codes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(50) NOT NULL,
  type ENUM('PERCENT','FIXED') NOT NULL,
  value DECIMAL(12,0) NOT NULL,
  minimum_subtotal DECIMAL(12,0) NOT NULL DEFAULT 0,
  maximum_discount DECIMAL(12,0) NULL,
  usage_limit INT UNSIGNED NULL,
  per_customer_limit INT UNSIGNED NOT NULL DEFAULT 1,
  starts_at TIMESTAMP NULL,
  ends_at TIMESTAMP NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_discount_code (code),
  KEY idx_discount_active (is_active),
  KEY idx_discount_dates (starts_at, ends_at),
  CONSTRAINT fk_discount_creator FOREIGN KEY (created_by)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS discount_usages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  discount_code_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NULL,
  order_id INT UNSIGNED NULL,
  discount_amount DECIMAL(12,0) NOT NULL,
  used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_discount_order (discount_code_id, order_id),
  KEY idx_discount_usage_customer (discount_code_id, customer_id),
  CONSTRAINT fk_discount_usage_code FOREIGN KEY (discount_code_id)
    REFERENCES discount_codes(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_discount_usage_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_discount_usage_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount_code VARCHAR(50) NULL AFTER subtotal,
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(12,0) NOT NULL DEFAULT 0 AFTER discount_code;

CREATE TABLE IF NOT EXISTS support_tickets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_number VARCHAR(30) NOT NULL,
  customer_id INT UNSIGNED NULL,
  order_id INT UNSIGNED NULL,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(100) NULL,
  subject VARCHAR(150) NOT NULL,
  department ENUM('SALES','ORDERS','RETURNS','TECHNICAL','OTHER') NOT NULL DEFAULT 'OTHER',
  status ENUM('OPEN','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
  priority ENUM('LOW','NORMAL','HIGH','URGENT') NOT NULL DEFAULT 'NORMAL',
  assigned_admin_id INT UNSIGNED NULL,
  last_message_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_support_ticket_number (ticket_number),
  KEY idx_support_status (status),
  KEY idx_support_customer (customer_id),
  KEY idx_support_order (order_id),
  CONSTRAINT fk_support_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_support_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_support_assigned_admin FOREIGN KEY (assigned_admin_id)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_id INT UNSIGNED NOT NULL,
  sender_type ENUM('CUSTOMER','ADMIN','SYSTEM') NOT NULL,
  sender_admin_id INT UNSIGNED NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_support_messages_ticket (ticket_id, created_at),
  CONSTRAINT fk_support_message_ticket FOREIGN KEY (ticket_id)
    REFERENCES support_tickets(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_support_message_admin FOREIGN KEY (sender_admin_id)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key),
  CONSTRAINT fk_store_setting_admin FOREIGN KEY (updated_by)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
