SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS cms_pages (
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

CREATE TABLE IF NOT EXISTS cms_sections (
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

INSERT IGNORE INTO cms_pages
  (slug, page_type, title, introduction, status, is_enabled, robots_index)
VALUES
  ('home', 'HOME', 'خرید آنلاین آجیل و خشکبار تازه', 'پسته، بادام، فندق و خشکبار را با بررسی وزن، بسته‌بندی و قیمت انتخاب کنید.', 'PUBLISHED', 1, 1),
  ('about', 'ABOUT', 'درباره ما', 'داستان و معرفی کسب‌وکار را از پنل مدیریت تکمیل کنید.', 'DRAFT', 1, 1),
  ('contact', 'CONTACT', 'تماس با ما', 'راه‌های تماس پس از تکمیل اطلاعات کسب‌وکار نمایش داده می‌شوند.', 'DRAFT', 1, 1),
  ('terms', 'TERMS', 'قوانین و مقررات خرید', 'پیش‌نویس؛ پیش از انتشار توسط مالک کسب‌وکار بازبینی شود.', 'DRAFT', 1, 1),
  ('shipping', 'SHIPPING', 'شرایط ارسال و تحویل سفارش', 'پیش‌نویس؛ اطلاعات هزینه و زمان باید با روش‌های فعال فروشگاه تطبیق داده شوند.', 'DRAFT', 1, 1),
  ('returns', 'RETURNS', 'شرایط بازگشت و مرجوعی کالا', 'پیش‌نویس؛ پیش از انتشار، قوانین جاری و فرایندهای فروشگاه بررسی شوند.', 'DRAFT', 1, 1),
  ('privacy', 'PRIVACY', 'سیاست حریم خصوصی', 'پیش‌نویس؛ رویه واقعی نگهداری و استفاده از داده‌ها را پیش از انتشار تکمیل کنید.', 'DRAFT', 1, 1);

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'hero', 'خرید آنلاین آجیل و خشکبار تازه',
  'پسته، بادام، فندق و خشکبار را با بررسی وزن، بسته‌بندی و قیمت انتخاب کنید.',
  10, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, button_text, button_url, display_order, is_enabled)
SELECT id, 'promo', 'پیشنهاد ویژه فروشگاه',
  'متن پیشنهاد خود را اینجا بنویسید. پیش از ثبت پیشنهاد، شرایط و قیمت نهایی را بررسی کنید.',
  'مشاهده محصولات', '/products', 20, 0 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'featured_categories', 'دسته‌بندی‌های منتخب',
  'دسته‌بندی‌ها از فهرست ثبت‌شده فروشگاه انتخاب می‌شوند.',
  30, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'featured_products', 'محصولات منتخب',
  'قیمت و موجودی محصولات از اطلاعات ثبت‌شده در پنل مدیریت خوانده می‌شود.',
  40, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'about_intro', 'انتخاب آگاهانه',
  'مشخصات، وزن و قیمت هر گزینه را پیش از ثبت سفارش بررسی کنید.',
  50, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'why_choose_us', 'چرا از ما خرید کنید؟',
  'اطلاعات قابل بررسی محصول، انتخاب وزن و بسته‌بندی و نمایش هزینه ارسال پیش از پرداخت.',
  60, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'trust', 'خرید آگاهانه و شفاف',
  'هزینه ارسال و مبلغ نهایی پیش از پرداخت در مرحله تسویه نمایش داده می‌شود.',
  70, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, button_text, button_url, display_order, is_enabled)
SELECT id, 'home_contact', 'نیاز به راهنمایی دارید؟',
  'اطلاعات تماس پس از تکمیل توسط مدیر نمایش داده می‌شود.',
  'تماس با ما', '/contact', 80, 1 FROM cms_pages WHERE slug='home';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'terms-general', 'شرایط عمومی خرید',
  'این متن پیش‌نویس است و باید پیش از انتشار توسط کسب‌وکار بازبینی و تکمیل شود.',
  10, 1 FROM cms_pages WHERE slug='terms';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'shipping-methods', 'روش‌های ارسال',
  'روش‌های تحویل و هزینه‌ها در مرحله ثبت سفارش بر اساس روش‌های فعال نمایش داده می‌شوند.',
  10, 1 FROM cms_pages WHERE slug='shipping';

INSERT IGNORE INTO cms_sections
  (page_id, section_key, title, body, display_order, is_enabled)
SELECT id, 'returns-general', 'درخواست بازگشت کالا',
  'برای بررسی آسیب‌دیدگی، مغایرت یا مشکل سفارش، ابتدا با پشتیبانی تماس بگیرید. شرایط نهایی باید توسط کسب‌وکار تکمیل شود.',
  10, 1 FROM cms_pages WHERE slug='returns';
