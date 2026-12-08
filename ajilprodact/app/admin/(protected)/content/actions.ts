'use server';

import { revalidatePath } from 'next/cache';
import { getActiveAdminId } from '@/lib/auth/admin';
import { execute, transaction } from '@/lib/db';
import { isValidPublicUrl } from '@/lib/cms/content';
import { requirePermission } from '@/lib/auth/rbac';

interface EditableSection {
  sectionKey: string;
  title: string;
  body: string;
  imageUrl: string;
  buttonText: string;
  buttonUrl: string;
  relatedIds: number[];
  displayOrder: number;
  isEnabled: boolean;
}

function isEditableSection(value: unknown): value is EditableSection {
  if (!value || typeof value !== 'object') return false;
  const section = value as Record<string, unknown>;
  return (
    typeof section.sectionKey === 'string' &&
    typeof section.title === 'string' &&
    typeof section.body === 'string' &&
    typeof section.imageUrl === 'string' &&
    typeof section.buttonText === 'string' &&
    typeof section.buttonUrl === 'string' &&
    Array.isArray(section.relatedIds) &&
    section.relatedIds.every((id) => Number.isSafeInteger(id) && Number(id) > 0) &&
    Number.isSafeInteger(section.displayOrder) &&
    typeof section.isEnabled === 'boolean'
  );
}

function isValidEmail(email: string): boolean {
  return !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function saveCmsPageAction(
  slug: string,
  formData: FormData,
  sections: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  await requirePermission(adminId, 'settings.write');
  if (!['home', 'about', 'contact', 'terms', 'shipping', 'returns', 'privacy'].includes(slug)) {
    return { ok: false, error: 'صفحه نامعتبر است' };
  }

  const title = String(formData.get('title') ?? '').trim();
  const introduction = String(formData.get('introduction') ?? '').trim();
  const status = String(formData.get('status') ?? 'DRAFT');
  const enabled = formData.get('isEnabled') === 'on';
  const seoTitle = String(formData.get('seoTitle') ?? '').trim();
  const seoDescription = String(formData.get('seoDescription') ?? '').trim();
  const canonicalUrl = String(formData.get('canonicalUrl') ?? '').trim();
  const ogImageUrl = String(formData.get('ogImageUrl') ?? '').trim();
  const robotsIndex = formData.get('robotsIndex') === 'on';

  if (title.length < 2 || title.length > 200) {
    return { ok: false, error: 'عنوان صفحه باید بین ۲ تا ۲۰۰ کاراکتر باشد' };
  }
  if (introduction.length > 5000 || seoDescription.length > 320) {
    return { ok: false, error: 'توضیحات از حداکثر طول مجاز بیشتر است' };
  }
  if (!['DRAFT', 'PUBLISHED'].includes(status)) {
    return { ok: false, error: 'وضعیت انتشار نامعتبر است' };
  }
  if (!isValidPublicUrl(canonicalUrl) || !isValidPublicUrl(ogImageUrl)) {
    return { ok: false, error: 'نشانی canonical یا تصویر اشتباه است' };
  }
  if (!Array.isArray(sections) || sections.length > 40 || !sections.every(isEditableSection)) {
    return { ok: false, error: 'حداکثر ۴۰ بخش برای هر صفحه مجاز است' };
  }
  const keys = new Set<string>();
  for (const section of sections as EditableSection[]) {
    if (
      !/^[a-z0-9][a-z0-9_-]{1,99}$/.test(section.sectionKey) ||
      keys.has(section.sectionKey)
    ) {
      return { ok: false, error: 'شناسه بخش‌ها باید یکتا و معتبر باشد' };
    }
    keys.add(section.sectionKey);
    if (
      section.title.length > 200 ||
      section.body.length > 10000 ||
      section.buttonText.length > 100 ||
      section.relatedIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      !isValidPublicUrl(section.buttonUrl) ||
      !isValidPublicUrl(section.imageUrl) ||
      !Number.isSafeInteger(section.displayOrder) ||
      section.displayOrder < 0 ||
      section.displayOrder > 100000
    ) {
      return { ok: false, error: 'اطلاعات یکی از بخش‌های صفحه نامعتبر است' };
    }
  }

  try {
    await transaction(async (conn) => {
      await conn.query(
        `UPDATE cms_pages SET title=?, introduction=?, status=?, is_enabled=?,
         seo_title=?, seo_description=?, canonical_url=?, og_image_url=?,
         robots_index=?, updated_by=?,
         published_at=IF(?='PUBLISHED', CURRENT_TIMESTAMP, NULL)
         WHERE slug=?`,
        [
          title,
          introduction || null,
          status,
          enabled ? 1 : 0,
          seoTitle || null,
          seoDescription || null,
          canonicalUrl || null,
          ogImageUrl || null,
          robotsIndex ? 1 : 0,
          adminId,
          status,
          slug,
        ]
      );

      const [pageRows] = await conn.query(
        'SELECT id FROM cms_pages WHERE slug=? LIMIT 1',
        [slug]
      );
      const page = (pageRows as Array<{ id: number }>)[0];
      if (!page) throw new Error('CMS page not found');

      await conn.query('DELETE FROM cms_sections WHERE page_id=?', [page.id]);
      for (const section of sections) {
        await conn.query(
          `INSERT INTO cms_sections
           (page_id, section_key, title, body, image_url, button_text,
           button_url, related_ids, display_order, is_enabled)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            page.id,
            section.sectionKey,
            section.title,
            section.body || null,
            section.imageUrl || null,
            section.buttonText || null,
            section.buttonUrl || null,
            section.relatedIds.length ? JSON.stringify(section.relatedIds) : null,
            section.displayOrder,
            section.isEnabled ? 1 : 0,
          ]
        );
      }
    });

    revalidatePath('/admin/content');
    revalidatePath(`/admin/content/${slug}`);
    revalidatePath(`/admin/content/preview/${slug}`);
    const publicPath = slug === 'home' ? '/' : `/${slug}`;
    revalidatePath(publicPath);
    revalidatePath('/sitemap.xml');
    revalidatePath('/');
    revalidatePath('/contact');
    return { ok: true };
  } catch (error) {
    console.error('CMS save failed:', error);
    return { ok: false, error: 'ذخیره محتوا انجام نشد. مهاجرت CMS را بررسی کنید.' };
  }
}

const BUSINESS_KEYS = [
  'business_name',
  'legal_owner_name',
  'business_phone',
  'mobile_number',
  'business_email',
  'business_address',
  'postal_code',
  'business_description',
  'support_hours',
  'instagram_url',
  'telegram_url',
  'whatsapp_url',
  'google_maps_url',
] as const;

export async function saveBusinessInfoAction(
  formData: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  await requirePermission(adminId, 'settings.write');

  const entries = BUSINESS_KEYS.map((key) => [
    key,
    String(formData.get(key) ?? '').trim(),
  ] as const);

  for (const [key, value] of entries) {
    if (value.length > 1000) {
      return { ok: false, error: 'یکی از اطلاعات بیش از حد طولانی است' };
    }
    if (key === 'business_email' && !isValidEmail(value)) {
      return { ok: false, error: 'ایمیل واردشده معتبر نیست' };
    }
    if (
      ['business_phone', 'mobile_number'].includes(key) &&
      value &&
      !/^[0-9+\s()-]{7,20}$/.test(value)
    ) {
      return { ok: false, error: 'شماره تماس معتبر نیست' };
    }
    if (
      ['instagram_url', 'telegram_url', 'whatsapp_url', 'google_maps_url'].includes(key) &&
      value &&
      !isValidPublicUrl(value)
    ) {
      return { ok: false, error: 'یکی از لینک‌ها باید URL معتبر HTTP/HTTPS باشد' };
    }
    if (key === 'postal_code' && value && !/^[0-9۰-۹]{10}$/.test(value)) {
      return { ok: false, error: 'کد پستی باید ۱۰ رقم باشد' };
    }
  }

  await transaction(async (conn) => {
    for (const [key, value] of entries) {
      await conn.query(
        `INSERT INTO store_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),
         updated_by=VALUES(updated_by)`,
        [key, value || null, adminId]
      );
    }
  });

  revalidatePath('/admin/content');
  revalidatePath('/admin/content/business');
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/contact');
  revalidatePath('/terms');
  revalidatePath('/shipping');
  revalidatePath('/returns');
  return { ok: true };
}

export async function setCmsPagePublicationAction(
  slug: string,
  status: 'DRAFT' | 'PUBLISHED'
): Promise<{ ok: true } | { ok: false; error: string }> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  await requirePermission(adminId, 'settings.write');
  if (status !== 'DRAFT' && status !== 'PUBLISHED') {
    return { ok: false, error: 'وضعیت انتشار نامعتبر است' };
  }
  if (!['home', 'about', 'contact', 'terms', 'shipping', 'returns', 'privacy'].includes(slug)) {
    return { ok: false, error: 'صفحه نامعتبر است' };
  }
  await execute(
    `UPDATE cms_pages SET status=?, updated_by=?,
     published_at=IF(?='PUBLISHED', CURRENT_TIMESTAMP, NULL) WHERE slug=?`,
    [status, adminId, status, slug]
  );
  revalidatePath('/admin/content');
  revalidatePath(slug === 'home' ? '/' : `/${slug}`);
  revalidatePath('/sitemap.xml');
  return { ok: true };
}

export async function setCmsPageEnabledAction(
  slug: string,
  enabled: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  await requirePermission(adminId, 'settings.write');
  if (typeof enabled !== 'boolean') return { ok: false, error: 'وضعیت صفحه نامعتبر است' };
  if (!['home', 'about', 'contact', 'terms', 'shipping', 'returns', 'privacy'].includes(slug)) {
    return { ok: false, error: 'صفحه نامعتبر است' };
  }
  await execute(
    'UPDATE cms_pages SET is_enabled=?, updated_by=? WHERE slug=?',
    [enabled ? 1 : 0, adminId, slug]
  );
  revalidatePath('/admin/content');
  revalidatePath(slug === 'home' ? '/' : `/${slug}`);
  revalidatePath('/sitemap.xml');
  return { ok: true };
}
