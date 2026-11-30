import { isMissingTableError, queryRows } from '@/lib/db';

export type CmsPageType =
  | 'HOME'
  | 'ABOUT'
  | 'CONTACT'
  | 'TERMS'
  | 'SHIPPING'
  | 'RETURNS'
  | 'PRIVACY'
  | 'CUSTOM';

export interface CmsPage {
  id: number;
  slug: string;
  page_type: CmsPageType;
  title: string;
  introduction: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  is_enabled: number;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  og_image_url: string | null;
  robots_index: number;
  published_at: string | null;
  updated_at: string;
}

export interface CmsSection {
  id: number;
  page_id: number;
  section_key: string;
  title: string;
  body: string | null;
  image_url: string | null;
  button_text: string | null;
  button_url: string | null;
  related_ids: number[] | null;
  display_order: number;
  is_enabled: number;
}

export interface BusinessInfo {
  business_name: string;
  legal_owner_name: string;
  business_phone: string;
  mobile_number: string;
  business_email: string;
  business_address: string;
  postal_code: string;
  business_description: string;
  support_hours: string;
  instagram_url: string;
  telegram_url: string;
  whatsapp_url: string;
  google_maps_url: string;
}

export async function getPublishedCmsPage(
  slug: string
): Promise<{ page: CmsPage; sections: CmsSection[] } | null> {
  try {
    const [page] = await queryRows<CmsPage>(
      `SELECT id, slug, page_type, title, introduction, status, is_enabled,
              seo_title, seo_description, canonical_url, og_image_url,
              robots_index, published_at, updated_at
       FROM cms_pages
       WHERE slug=? AND status='PUBLISHED' AND is_enabled=1
       LIMIT 1`,
      [slug]
    );
    if (!page) return null;
    const sections = await queryRows<CmsSection>(
      `SELECT id, page_id, section_key, title, body, image_url,
              button_text, button_url, related_ids, display_order, is_enabled
       FROM cms_sections
       WHERE page_id=? AND is_enabled=1
       ORDER BY display_order, id`,
      [page.id]
    );
    return { page, sections };
  } catch (error) {
    if (isMissingTableError(error)) return null;
    throw error;
  }
}

export async function getCmsPublicState(
  slug: string
): Promise<
  | { state: 'missing' }
  | { state: 'unpublished'; page: CmsPage }
  | { state: 'published'; page: CmsPage; sections: CmsSection[] }
> {
  try {
    const [page] = await queryRows<CmsPage>(
      `SELECT id, slug, page_type, title, introduction, status, is_enabled,
              seo_title, seo_description, canonical_url, og_image_url,
              robots_index, published_at, updated_at
       FROM cms_pages WHERE slug=? LIMIT 1`,
      [slug]
    );
    if (!page) return { state: 'missing' };
    if (page.status !== 'PUBLISHED' || page.is_enabled !== 1) {
      return { state: 'unpublished', page };
    }
    const sections = await queryRows<CmsSection>(
      `SELECT id, page_id, section_key, title, body, image_url,
              button_text, button_url, related_ids, display_order, is_enabled
       FROM cms_sections WHERE page_id=? AND is_enabled=1
       ORDER BY display_order, id`,
      [page.id]
    );
    return { state: 'published', page, sections };
  } catch (error) {
    if (isMissingTableError(error)) return { state: 'missing' };
    throw error;
  }
}

export async function getBusinessInfo(): Promise<BusinessInfo> {
  const info: BusinessInfo = {
    business_name: '',
    legal_owner_name: '',
    business_phone: '',
    mobile_number: '',
    business_email: '',
    business_address: '',
    postal_code: '',
    business_description: '',
    support_hours: '',
    instagram_url: '',
    telegram_url: '',
    whatsapp_url: '',
    google_maps_url: '',
  };
  try {
    const rows = await queryRows<{ setting_key: string; setting_value: string | null }>(
      `SELECT setting_key, setting_value FROM store_settings
       WHERE setting_key IN (
         'business_name','legal_owner_name','business_phone','mobile_number',
         'business_email','business_address','postal_code','business_description',
         'support_hours','instagram_url','telegram_url','whatsapp_url','google_maps_url'
       )`
    );
    for (const row of rows) {
      if (row.setting_key in info) {
        info[row.setting_key as keyof BusinessInfo] = row.setting_value?.trim() ?? '';
      }
    }
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }
  return info;
}

export async function getAdminCmsPage(slug: string): Promise<{
  page: CmsPage;
  sections: CmsSection[];
} | null> {
  const [page] = await queryRows<CmsPage>(
    `SELECT id, slug, page_type, title, introduction, status, is_enabled,
            seo_title, seo_description, canonical_url, og_image_url,
            robots_index, published_at, updated_at
     FROM cms_pages WHERE slug=? LIMIT 1`,
    [slug]
  );
  if (!page) return null;
  const sections = await queryRows<CmsSection>(
    `SELECT id, page_id, section_key, title, body, image_url,
            button_text, button_url, related_ids, display_order, is_enabled
     FROM cms_sections WHERE page_id=? ORDER BY display_order, id`,
    [page.id]
  );
  return { page, sections };
}

export function isValidPublicUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return value.startsWith('/') && !value.startsWith('//');
  }
}

export function sectionByKey(
  sections: CmsSection[],
  key: string
): CmsSection | undefined {
  return sections.find((section) => section.section_key === key);
}
