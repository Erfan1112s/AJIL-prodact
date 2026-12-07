-- db/schema.sql
-- اسکیمای کامل پروژه کاتالوگ آجیل و خشکبار
-- 19 جدول (14 جدول قبلی + 5 جدول احراز هویت یکپارچه)
-- اجرا: mariadb -u root ajil_catalog < db/schema.sql

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ==========================================
-- حذف جدول‌ها (ترتیب: فرزندان قبل از والدین)
-- ==========================================
DROP TABLE IF EXISTS cms_sections;
DROP TABLE IF EXISTS cms_pages;
DROP TABLE IF EXISTS support_messages;
DROP TABLE IF EXISTS support_tickets;
DROP TABLE IF EXISTS discount_usages;
DROP TABLE IF EXISTS discount_codes;
DROP TABLE IF EXISTS store_settings;
DROP TABLE IF EXISTS user_sessions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;

DROP TABLE IF EXISTS review_votes;
DROP TABLE IF EXISTS review_media;
DROP TABLE IF EXISTS product_reviews;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS product_branch_stock;
DROP TABLE IF EXISTS batches;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS admin_users;

SET FOREIGN_KEY_CHECKS = 1;


-- ==========================================
-- جدول 1: admin_users (بدون وابستگی)
-- ==========================================
CREATE TABLE admin_users (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username       VARCHAR(50) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  full_name      VARCHAR(100) NULL,
  role           ENUM('SUPER_ADMIN', 'ADMIN', 'EDITOR') NOT NULL DEFAULT 'ADMIN',
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at  TIMESTAMP NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_admin_username (username),
  KEY idx_admin_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 2: customers (بدون وابستگی)
-- ==========================================
CREATE TABLE customers (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone             VARCHAR(15) NOT NULL,
  national_code     VARCHAR(10) NULL,
  full_name         VARCHAR(100) NULL,
  email             VARCHAR(100) NULL,
  password_hash     VARCHAR(255) NULL,
  otp_code          VARCHAR(6) NULL,
  otp_expires_at    TIMESTAMP NULL,
  otp_attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  otp_last_sent_at  TIMESTAMP NULL,
  otp_verified_at   TIMESTAMP NULL,
  default_address   TEXT NULL,
  admin_note        TEXT NULL,
  order_count       INT UNSIGNED NOT NULL DEFAULT 0,
  last_order_at     TIMESTAMP NULL,
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_customers_phone (phone),
  KEY idx_customers_national (national_code),
  KEY idx_customers_name (full_name),
  KEY idx_customers_last_order (last_order_at),
  KEY idx_customers_active (is_active),
  KEY idx_customers_otp_expires (otp_expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 3: roles (بدون وابستگی)
-- ==========================================
CREATE TABLE roles (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(50) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description  TEXT NULL,
  is_system    TINYINT(1) NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 4: permissions (بدون وابستگی)
-- ==========================================
CREATE TABLE permissions (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  permission_key VARCHAR(100) NOT NULL,
  display_name   VARCHAR(150) NOT NULL,
  group_name     VARCHAR(50) NOT NULL,
  description    VARCHAR(255) NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_permissions_key (permission_key),
  KEY idx_permissions_group (group_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 5: role_permissions
-- ==========================================
CREATE TABLE role_permissions (
  role_id       INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id),
  KEY idx_role_permissions_perm (permission_id),
  CONSTRAINT fk_role_permissions_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_role_permissions_perm
    FOREIGN KEY (permission_id) REFERENCES permissions(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 6: users (وابسته به roles, customers, admin_users)
-- ==========================================
CREATE TABLE users (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone               VARCHAR(15) NULL,
  username            VARCHAR(50) NULL,
  email               VARCHAR(100) NULL,
  password_hash       VARCHAR(255) NULL,
  full_name           VARCHAR(100) NULL,
  national_code       VARCHAR(10) NULL,
  user_type           ENUM('CUSTOMER', 'STAFF') NOT NULL DEFAULT 'CUSTOMER',
  role_id             INT UNSIGNED NOT NULL,
  customer_id         INT UNSIGNED NULL,
  staff_id            INT UNSIGNED NULL,
  is_active           TINYINT(1) NOT NULL DEFAULT 1,
  is_locked           TINYINT(1) NOT NULL DEFAULT 0,
  failed_login_count  INT UNSIGNED NOT NULL DEFAULT 0,
  locked_until        TIMESTAMP NULL,
  last_login_at       TIMESTAMP NULL,
  last_login_ip       VARCHAR(45) NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_phone (phone),
  UNIQUE KEY uk_users_username (username),
  KEY idx_users_role (role_id),
  KEY idx_users_type (user_type),
  KEY idx_users_customer (customer_id),
  KEY idx_users_staff (staff_id),
  KEY idx_users_active (is_active),
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_users_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_staff
    FOREIGN KEY (staff_id) REFERENCES admin_users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 7: user_sessions (وابسته به users)
-- ==========================================
CREATE TABLE user_sessions (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED NOT NULL,
  token_hash     VARCHAR(128) NOT NULL,
  ip_address     VARCHAR(45) NULL,
  user_agent     VARCHAR(500) NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_active_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at     TIMESTAMP NOT NULL,
  revoked_at     TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_sessions_token (token_hash),
  KEY idx_user_sessions_user (user_id),
  KEY idx_user_sessions_expires (expires_at),
  CONSTRAINT fk_user_sessions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 8: categories (self-ref)
-- ==========================================
CREATE TABLE categories (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  slug          VARCHAR(120) NOT NULL,
  description   TEXT NULL,
  image_url     VARCHAR(500) NULL,
  parent_id     INT UNSIGNED NULL,
  sort_order    INT NOT NULL DEFAULT 0,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_slug (slug),
  KEY idx_categories_parent (parent_id),
  KEY idx_categories_active_sort (is_active, sort_order),
  CONSTRAINT fk_categories_parent
    FOREIGN KEY (parent_id) REFERENCES categories(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 9: branches (بدون وابستگی)
-- ==========================================
CREATE TABLE branches (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL,
  address     TEXT NULL,
  phone       VARCHAR(15) NULL,
  lat         DECIMAL(10, 7) NULL,
  lng         DECIMAL(10, 7) NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_branches_slug (slug),
  KEY idx_branches_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 10: products (وابسته به categories)
-- ==========================================
CREATE TABLE products (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(200) NOT NULL,
  slug          VARCHAR(220) NOT NULL,
  description   TEXT NULL,
  short_desc    VARCHAR(500) NULL,
  category_id   INT UNSIGNED NOT NULL,
  meta_title    VARCHAR(70) NULL,
  meta_desc     VARCHAR(160) NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  is_featured   TINYINT(1) NOT NULL DEFAULT 0,
  view_count    INT UNSIGNED NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_products_slug (slug),
  KEY idx_products_category (category_id),
  KEY idx_products_active_featured (is_active, is_featured),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 11: product_variants (وابسته به products)
-- ==========================================
CREATE TABLE product_variants (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id       INT UNSIGNED NOT NULL,
  weight_gram      INT UNSIGNED NOT NULL,
  packaging_type   VARCHAR(50) NOT NULL DEFAULT 'standard',
  packaging_label  VARCHAR(100) NULL,
  price            DECIMAL(12, 0) NOT NULL,
  compare_price    DECIMAL(12, 0) NULL,
  sku              VARCHAR(50) NULL,
  image_url        VARCHAR(500) NULL,
  is_active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_variants_sku (sku),
  UNIQUE KEY uk_variants_product_weight_packaging
    (product_id, weight_gram, packaging_type),
  KEY idx_variants_product_active (product_id, is_active),
  KEY idx_variants_weight (weight_gram),
  CONSTRAINT fk_variants_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 12: product_images (وابسته به products)
-- ==========================================
CREATE TABLE product_images (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id   INT UNSIGNED NOT NULL,
  url          VARCHAR(500) NOT NULL,
  alt          VARCHAR(200) NULL,
  sort_order   INT NOT NULL DEFAULT 0,
  is_primary   TINYINT(1) NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_images_product_primary (product_id, is_primary),
  KEY idx_images_product_sort (product_id, sort_order),
  CONSTRAINT fk_images_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 13: batches (وابسته به products)
-- ==========================================
CREATE TABLE batches (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  batch_code             VARCHAR(30) NOT NULL,
  product_id             INT UNSIGNED NOT NULL,
  supplier_name          VARCHAR(150) NULL,
  harvest_date           DATE NULL,
  roast_date             DATE NULL,
  pack_date              DATE NULL,
  expiry_date            DATE NULL,
  freshness_mode         ENUM('MANUAL', 'AUTO') NOT NULL DEFAULT 'MANUAL',
  freshness_score        TINYINT UNSIGNED NOT NULL DEFAULT 100,
  freshness_base_score   TINYINT UNSIGNED NOT NULL DEFAULT 100,
  freshness_base_date    DATE NULL,
  freshness_annual_decay TINYINT UNSIGNED NOT NULL DEFAULT 50,
  qc_note                TEXT NULL,
  is_active              TINYINT(1) NOT NULL DEFAULT 1,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_batches_code (batch_code),
  KEY idx_batches_product (product_id),
  KEY idx_batches_freshness (freshness_score),
  CONSTRAINT fk_batches_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 14: product_branch_stock (وابسته به branches, products)
-- ==========================================
CREATE TABLE product_branch_stock (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  branch_id              INT UNSIGNED NOT NULL,
  product_id             INT UNSIGNED NOT NULL,
  total_weight_grams     INT NOT NULL DEFAULT 0,
  reserved_weight_grams  INT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_product_branch_stock (branch_id, product_id),
  KEY idx_product_branch_stock_product (product_id),
  CONSTRAINT fk_product_branch_stock_branch
    FOREIGN KEY (branch_id) REFERENCES branches(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_product_branch_stock_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 15: orders (وابسته به customers, branches)
-- ==========================================
CREATE TABLE orders (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number          VARCHAR(20) NOT NULL,
  checkout_request_key  CHAR(36) NULL,
  checkout_request_hash CHAR(64) NULL,
  customer_id           INT UNSIGNED NULL,
  customer_name         VARCHAR(100) NOT NULL,
  customer_phone        VARCHAR(15) NOT NULL,
  customer_email        VARCHAR(100) NULL,
  province              VARCHAR(100) NULL,
  city                  VARCHAR(100) NULL,
  address               TEXT NULL,
  postal_code           VARCHAR(10) NULL,
  subtotal              DECIMAL(12, 0) NOT NULL DEFAULT 0,
  discount_code         VARCHAR(50) NULL,
  discount_amount       DECIMAL(12, 0) NOT NULL DEFAULT 0,
  shipping_cost         DECIMAL(12, 0) NOT NULL DEFAULT 0,
  total_amount          DECIMAL(12, 0) NOT NULL,
  status                ENUM(
                          'PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'
                        ) NOT NULL DEFAULT 'PENDING',
  delivery_method       ENUM('SHIPPING', 'PICKUP') NOT NULL DEFAULT 'SHIPPING',
  shipping_provider     ENUM('SNAPP', 'POST', 'NONE') NOT NULL DEFAULT 'NONE',
  payment_method        VARCHAR(20) NULL,
  payment_ref           VARCHAR(100) NULL,
  payment_authority     VARCHAR(100) NULL,
  payment_url           VARCHAR(1000) NULL,
  payment_gateway       VARCHAR(50) NULL,
  payment_receipt_url   VARCHAR(500) NULL,
  payment_verified_at   TIMESTAMP NULL,
  payment_verified_by_admin TINYINT(1) NOT NULL DEFAULT 0,
  payment_verified_admin_id BIGINT UNSIGNED NULL,
  payment_admin_note    VARCHAR(500) NULL,
  branch_id             INT UNSIGNED NULL,
  tracking_code         VARCHAR(50) NULL,
  note                  TEXT NULL,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_orders_number (order_number),
  UNIQUE KEY uk_orders_checkout_request_key (checkout_request_key),
  KEY idx_orders_status (status),
  KEY idx_orders_customer (customer_id),
  KEY idx_orders_payment_gateway (payment_gateway),
  KEY idx_orders_phone (customer_phone),
  KEY idx_orders_created (created_at),
  KEY idx_orders_branch (branch_id),
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_branch
    FOREIGN KEY (branch_id) REFERENCES branches(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 16: order_items (وابسته به orders, products, product_variants)
-- ==========================================
CREATE TABLE order_items (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id          INT UNSIGNED NOT NULL,
  product_id        INT UNSIGNED NOT NULL,
  variant_id        INT UNSIGNED NOT NULL,
  product_name      VARCHAR(200) NOT NULL,
  weight_gram       INT UNSIGNED NOT NULL,
  packaging_type    VARCHAR(50) NOT NULL DEFAULT 'standard',
  packaging_label   VARCHAR(100) NULL,
  price             DECIMAL(12, 0) NOT NULL,
  quantity          INT UNSIGNED NOT NULL DEFAULT 1,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  KEY idx_order_items_product (product_id),
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_variant
    FOREIGN KEY (variant_id) REFERENCES product_variants(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 17: product_reviews (وابسته به products, customers)
-- ==========================================
CREATE TABLE product_reviews (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id             INT UNSIGNED NOT NULL,
  customer_id            INT UNSIGNED NOT NULL,
  rating                 TINYINT UNSIGNED NOT NULL,
  title                  VARCHAR(100) NULL,
  body                   TEXT NULL,
  is_verified_purchase   TINYINT(1) NOT NULL DEFAULT 0,
  is_approved            TINYINT(1) NOT NULL DEFAULT 0,
  approved_at            TIMESTAMP NULL,
  admin_reply            TEXT NULL,
  admin_reply_at         TIMESTAMP NULL,
  helpful_count          INT UNSIGNED NOT NULL DEFAULT 0,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_review_customer_product (customer_id, product_id),
  KEY idx_reviews_product_approved (product_id, is_approved),
  KEY idx_reviews_approved_created (is_approved, created_at),
  KEY idx_reviews_customer (customer_id),
  KEY idx_reviews_rating (rating),
  CONSTRAINT fk_reviews_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 18: review_media (وابسته به product_reviews)
-- ==========================================
CREATE TABLE review_media (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  review_id      INT UNSIGNED NOT NULL,
  media_type     ENUM('IMAGE', 'VIDEO') NOT NULL DEFAULT 'IMAGE',
  url            VARCHAR(500) NOT NULL,
  thumbnail_url  VARCHAR(500) NULL,
  sort_order     INT NOT NULL DEFAULT 0,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_review_media_review (review_id, sort_order),
  CONSTRAINT fk_review_media_review
    FOREIGN KEY (review_id) REFERENCES product_reviews(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- جدول 19: review_votes (وابسته به product_reviews, customers)
-- ==========================================
CREATE TABLE review_votes (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  review_id    INT UNSIGNED NOT NULL,
  customer_id  INT UNSIGNED NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_review_vote (review_id, customer_id),
  KEY idx_review_votes_review (review_id),
  KEY idx_review_votes_customer (customer_id),
  CONSTRAINT fk_review_votes_review
    FOREIGN KEY (review_id) REFERENCES product_reviews(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_review_votes_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE discount_codes (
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

CREATE TABLE discount_usages (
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

CREATE TABLE support_tickets (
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

CREATE TABLE support_messages (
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

CREATE TABLE store_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key),
  CONSTRAINT fk_store_setting_admin FOREIGN KEY (updated_by)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cms_pages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(100) NOT NULL,
  page_type ENUM('HOME','ABOUT','CONTACT','TERMS','SHIPPING','RETURNS','PRIVACY','CUSTOM') NOT NULL,
  title VARCHAR(200) NOT NULL,
  introduction TEXT NULL,
  status ENUM('DRAFT','PUBLISHED') NOT NULL DEFAULT 'DRAFT',
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  seo_title VARCHAR(200) NULL,
  seo_description VARCHAR(320) NULL,
  canonical_url VARCHAR(500) NULL,
  og_image_url VARCHAR(500) NULL,
  robots_index TINYINT(1) NOT NULL DEFAULT 1,
  published_at TIMESTAMP NULL,
  updated_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cms_page_slug (slug),
  KEY idx_cms_page_publication (status, is_enabled),
  CONSTRAINT fk_cms_page_admin FOREIGN KEY (updated_by)
    REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cms_sections (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  page_id INT UNSIGNED NOT NULL,
  section_key VARCHAR(100) NOT NULL,
  title VARCHAR(200) NOT NULL DEFAULT '',
  body TEXT NULL,
  image_url VARCHAR(500) NULL,
  button_text VARCHAR(100) NULL,
  button_url VARCHAR(500) NULL,
  related_ids JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_cms_section_key (page_id, section_key),
  KEY idx_cms_section_order (page_id, is_enabled, display_order),
  CONSTRAINT fk_cms_section_page FOREIGN KEY (page_id)
    REFERENCES cms_pages(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO cms_pages
  (slug, page_type, title, introduction, status, is_enabled, robots_index)
VALUES
  ('home','HOME','خرید آنلاین آجیل و خشکبار تازه','پسته، بادام، فندق و خشکبار را با بررسی وزن، بسته‌بندی و قیمت انتخاب کنید.','PUBLISHED',1,1),
  ('about','ABOUT','درباره ما','داستان و معرفی کسب‌وکار را از پنل مدیریت تکمیل کنید.','DRAFT',1,1),
  ('contact','CONTACT','تماس با ما','راه‌های تماس پس از تکمیل اطلاعات کسب‌وکار نمایش داده می‌شوند.','DRAFT',1,1),
  ('terms','TERMS','قوانین و مقررات خرید','پیش‌نویس؛ پیش از انتشار توسط مالک کسب‌وکار بازبینی شود.','DRAFT',1,1),
  ('shipping','SHIPPING','شرایط ارسال و تحویل سفارش','پیش‌نویس؛ اطلاعات هزینه و زمان باید با روش‌های فعال فروشگاه تطبیق داده شوند.','DRAFT',1,1),
  ('returns','RETURNS','شرایط بازگشت و مرجوعی کالا','پیش‌نویس؛ پیش از انتشار، قوانین جاری و فرایندهای فروشگاه بررسی شوند.','DRAFT',1,1),
  ('privacy','PRIVACY','سیاست حریم خصوصی','پیش‌نویس؛ رویه واقعی نگهداری و استفاده از داده‌ها را پیش از انتشار تکمیل کنید.','DRAFT',1,1);

INSERT INTO cms_sections
  (page_id, section_key, title, body, button_text, button_url, display_order, is_enabled)
SELECT p.id, s.section_key, s.title, s.body, s.button_text, s.button_url, s.display_order, 1
FROM cms_pages p
JOIN (
  SELECT 'home' AS slug, 'hero' AS section_key, 'خرید آنلاین آجیل و خشکبار تازه' AS title,
    'پسته، بادام، فندق و خشکبار را با بررسی وزن، بسته‌بندی و قیمت انتخاب کنید.' AS body,
    'مشاهده محصولات' AS button_text, '/products' AS button_url, 10 AS display_order
  UNION ALL SELECT 'home','promo','پیشنهاد ویژه فروشگاه','متن پیشنهاد خود را اینجا بنویسید. پیش از ثبت پیشنهاد، شرایط و قیمت نهایی را بررسی کنید.','مشاهده محصولات','/products',20
  UNION ALL SELECT 'home','featured_categories','دسته‌بندی‌های منتخب','دسته‌بندی‌ها از فهرست ثبت‌شده فروشگاه انتخاب می‌شوند.',NULL,NULL,30
  UNION ALL SELECT 'home','featured_products','محصولات منتخب','قیمت و موجودی محصولات از اطلاعات ثبت‌شده در پنل مدیریت خوانده می‌شود.',NULL,NULL,40
  UNION ALL SELECT 'home','about_intro','انتخاب آگاهانه','مشخصات، وزن و قیمت هر گزینه را پیش از ثبت سفارش بررسی کنید.',NULL,NULL,50
  UNION ALL SELECT 'home','why_choose_us','چرا از ما خرید کنید؟','اطلاعات قابل بررسی محصول، انتخاب وزن و بسته‌بندی و نمایش هزینه ارسال پیش از پرداخت.',NULL,NULL,60
  UNION ALL SELECT 'home','trust','خرید آگاهانه و شفاف','هزینه ارسال و مبلغ نهایی پیش از پرداخت در مرحله تسویه نمایش داده می‌شود.',NULL,NULL,70
  UNION ALL SELECT 'home','home_contact','نیاز به راهنمایی دارید؟','اطلاعات تماس پس از تکمیل توسط مدیر نمایش داده می‌شود.','تماس با ما','/contact',80
  UNION ALL SELECT 'home','footer_content','درباره فروشگاه',NULL,NULL,NULL,90
  UNION ALL SELECT 'terms','terms-general','شرایط عمومی خرید','این پیش‌نویس باید با رویه واقعی فروشگاه و مقررات لازم‌الاجرا تطبیق و توسط مالک کسب‌وکار بازبینی شود.',NULL,NULL,10
  UNION ALL SELECT 'terms','terms-customer','مسئولیت‌های مشتری','مشتری مسئول ارائه اطلاعات صحیح برای ثبت سفارش و تحویل است. جزئیات تکمیلی را پیش از انتشار مشخص کنید.',NULL,NULL,20
  UNION ALL SELECT 'terms','terms-product-pricing','اطلاعات کالا و قیمت','مشخصات، وزن یا اندازه بسته، قیمت و وضعیت موجودی هر کالا در صفحه همان محصول نمایش داده می‌شود.',NULL,NULL,30
  UNION ALL SELECT 'terms','terms-order','ثبت سفارش','جزئیات ثبت و تأیید سفارش باید مطابق فرایند فعال فروشگاه تکمیل شود.',NULL,NULL,40
  UNION ALL SELECT 'terms','terms-payment','شرایط پرداخت','روش‌های پرداخت فعال را مطابق تنظیمات واقعی درگاه و فرایند فروشگاه شرح دهید. اطلاعات محرمانه پرداخت را درج نکنید.',NULL,NULL,50
  UNION ALL SELECT 'terms','terms-cancel','لغو سفارش','زمان و روش درخواست لغو را بر اساس وضعیت آماده‌سازی و ارسال، پس از تطبیق با قوانین جاری، درج کنید.',NULL,NULL,60
  UNION ALL SELECT 'terms','terms-seller','مسئولیت‌های فروشگاه','مسئولیت‌های فروشگاه را مطابق رویه عملیاتی و تعهدات قانونی واقعی تکمیل کنید.',NULL,NULL,70
  UNION ALL SELECT 'terms','terms-privacy','حریم خصوصی و اطلاعات مشتری','استفاده از اطلاعات را مطابق رویه واقعی فروشگاه و قوانین مربوط توضیح دهید.',NULL,NULL,80
  UNION ALL SELECT 'terms','terms-dispute','رسیدگی به اختلاف','راه تماس و مراحل بررسی اختلاف را مشخص کنید؛ این متن جایگزین حقوق قانونی طرفین نیست.',NULL,NULL,90
  UNION ALL SELECT 'shipping','shipping-methods','روش‌های ارسال','روش‌ها، محدوده، هزینه و زمان را فقط پس از تطبیق با گزینه‌های واقعی تسویه‌حساب و قراردادهای فعال تکمیل کنید.',NULL,NULL,10
  UNION ALL SELECT 'shipping','shipping-areas','محدوده‌های تحت پوشش','استان‌ها و شهرهای قابل ارسال را مطابق روش‌های فعال حمل‌ونقل ثبت کنید.',NULL,NULL,20
  UNION ALL SELECT 'shipping','shipping-estimates','زمان آماده‌سازی و تحویل','زمان را فقط در صورت تأیید عملیاتی درج کنید؛ از اعلام زمان قطعی تأییدنشده خودداری شود.',NULL,NULL,30
  UNION ALL SELECT 'shipping','shipping-fees','هزینه ارسال و ارسال رایگان','هزینه و هر شرط تخفیف باید با محاسبه‌گر فعلی فروشگاه یکسان باشد.',NULL,NULL,40
  UNION ALL SELECT 'shipping','shipping-tracking','پیگیری سفارش','روش پیگیری را مطابق فرایند واقعی فروشگاه توضیح دهید.',NULL,NULL,50
  UNION ALL SELECT 'shipping','shipping-responsibility','تحویل و شرایط استثنایی','روش هماهنگی تحویل و اطلاع‌رسانی تأخیر را با رویه اجرایی واقعی تکمیل کنید.',NULL,NULL,60
  UNION ALL SELECT 'returns','returns-general','درخواست بازگشت کالا','این پیش‌نویس باید با مقررات جاری و ماهیت مواد غذایی تطبیق و پیش از انتشار بازبینی شود.',NULL,NULL,10
  UNION ALL SELECT 'returns','returns-conditions','شرایط بررسی درخواست','وضعیت کالا، بسته‌بندی، زمان ثبت درخواست و مدارک لازم را اعلام کنید؛ از وعده بازگشت بی‌قیدوشرط خودداری شود.',NULL,NULL,20
  UNION ALL SELECT 'returns','returns-damage','کالای آسیب‌دیده یا معیوب','روش ثبت گزارش آسیب یا عیب، تصاویر موردنیاز و مسیر بررسی را شرح دهید.',NULL,NULL,30
  UNION ALL SELECT 'returns','returns-incorrect','مغایرت یا کالای اشتباه','مهلت و راه تماس برای گزارش مغایرت را مطابق رویه واقعی درج کنید.',NULL,NULL,40
  UNION ALL SELECT 'returns','returns-food-safety','محصولات غذایی و بسته‌بندی بازشده','درخواست کالای آسیب‌دیده، معیوب، اشتباه یا بسته‌بندی بازشده را جداگانه بررسی کنید؛ ملاحظات بهداشت مواد غذایی و حقوق قانونی مشتری را در نظر بگیرید.',NULL,NULL,50
  UNION ALL SELECT 'returns','returns-refund','فرایند و زمان بازپرداخت','مراحل و بازه زمانی را فقط مطابق فرایند مالی واقعی درج کنید.',NULL,NULL,60
  UNION ALL SELECT 'returns','returns-support','راه ارتباط برای پیگیری','راه تماس را پس از تکمیل اطلاعات پشتیبانی به‌صورت مرکزی ثبت کنید.',NULL,NULL,70
  UNION ALL SELECT 'returns','returns-exclusions','موارد نیازمند بررسی جداگانه','هر محدودیت را فقط پس از بررسی انطباق آن با قوانین جاری درج کنید؛ این پیش‌نویس ادعای تأیید حقوقی ندارد.',NULL,NULL,80
) s ON s.slug=p.slug;