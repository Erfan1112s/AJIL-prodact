ALTER TABLE orders
  ADD COLUMN checkout_request_key CHAR(36) NULL AFTER order_number,
  ADD COLUMN checkout_request_hash CHAR(64) NULL AFTER checkout_request_key,
  ADD COLUMN payment_url VARCHAR(1000) NULL AFTER payment_authority,
  ADD UNIQUE KEY uk_orders_checkout_request_key (checkout_request_key);