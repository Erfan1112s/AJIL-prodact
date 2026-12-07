import Link from 'next/link';
import type { Metadata } from 'next';
import { getBusinessInfo, type CmsPage } from '@/lib/cms/content';
import { queryRows } from '@/lib/db';
import ContentPageControls from './ContentPageControls';

export const metadata: Metadata = {
  title: 'مدیریت محتوای سایت',
  robots: { index: false, follow: false },
};

const REQUIRED_SLUGS = ['home', 'about', 'contact', 'terms', 'shipping', 'returns', 'privacy'];
const LABELS: Record<string, string> = {
  home: 'صفحه اصلی',
  about: 'درباره ما',
  contact: 'تماس با ما',
  terms: 'قوانین و مقررات خرید',
  shipping: 'ارسال و تحویل',
  returns: 'بازگشت و مرجوعی',
  privacy: 'حریم خصوصی',
};

export default async function ContentDashboardPage() {
  const pages = await queryRows<CmsPage>(
    `SELECT id, slug, page_type, title, introduction, status, is_enabled,
            seo_title, seo_description, canonical_url, og_image_url,
            robots_index, published_at, updated_at
     FROM cms_pages ORDER BY FIELD(slug,'home','about','contact','terms','shipping','returns'), title`
  );
  const business = await getBusinessInfo();
  const homepageSections = await queryRows<{ section_key: string }>(
    `SELECT section_key FROM cms_sections
     WHERE page_id=(SELECT id FROM cms_pages WHERE slug='home' LIMIT 1)
       AND is_enabled=1`
  );
  const homeHasHero = homepageSections.some((section) => section.section_key === 'hero');
  const publishedSlugs = new Set(
    pages.filter((page) => page.status === 'PUBLISHED' && page.is_enabled).map((page) => page.slug)
  );
  const pricingRows = await queryRows<{ product_count: number }>(
    `SELECT COUNT(DISTINCT p.id) AS product_count
     FROM products p
     INNER JOIN product_variants pv ON pv.product_id=p.id
     WHERE p.is_active=1 AND pv.is_active=1 AND pv.price>0`
  );
  const paidGatewayReady = Boolean(
    process.env.PAYMENT_ZARINPAL_ENABLED === 'true' &&
    process.env.ZARINPAL_MERCHANT_ID
  );

  const checklist = [
    { title: 'محتوای اصلی صفحه خانه', done: publishedSlugs.has('home') && homeHasHero, href: '/admin/content/home' },
    { title: 'اطلاعات هویت کسب‌وکار', done: Boolean(business.business_name && business.legal_owner_name), href: '/admin/content/business' },
    { title: 'نشانی و اطلاعات تماس', done: Boolean((business.business_phone || business.mobile_number || business.business_email) && business.business_address && business.postal_code), href: '/admin/content/business' },
    { title: 'صفحه درباره ما', done: publishedSlugs.has('about'), href: '/admin/content/about' },
    { title: 'صفحه تماس با ما', done: publishedSlugs.has('contact') && Boolean(business.business_phone || business.mobile_number || business.business_email), href: '/admin/content/contact' },
    { title: 'قوانین خرید', done: publishedSlugs.has('terms'), href: '/admin/content/terms' },
    { title: 'سیاست حریم خصوصی', done: publishedSlugs.has('privacy'), href: '/admin/content/privacy' },
    { title: 'شرایط ارسال', done: publishedSlugs.has('shipping'), href: '/admin/content/shipping' },
    { title: 'شرایط مرجوعی', done: publishedSlugs.has('returns'), href: '/admin/content/returns' },
    { title: 'محصول فعال با قیمت معتبر', done: Number(pricingRows[0]?.product_count ?? 0) > 0, href: '/admin/products' },
    { title: 'پیکربندی زرین‌پال', done: paidGatewayReady, review: !paidGatewayReady, href: '/admin/settings' },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-black text-coffee-900">مدیریت محتوای سایت</h1>
        <p className="mt-1 text-sm text-coffee-500">صفحات عمومی، اطلاعات کسب‌وکار و موتور جست‌وجو</p>
      </header>

      <section className="rounded-2xl border border-coffee-200 bg-white p-5">
        <h2 className="mb-4 font-bold text-coffee-900">صفحات قابل مدیریت</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {REQUIRED_SLUGS.map((slug) => {
            const page = pages.find((item) => item.slug === slug);
            return (
              <article key={slug} className="rounded-xl border border-coffee-100 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-coffee-800">{LABELS[slug]}</h3>
                  <Status page={page} />
                </div>
                <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-coffee-500">
                  {page?.introduction || 'محتوا هنوز تکمیل نشده است'}
                </p>
                <div className="mt-4 flex gap-2">
                  <Link href={`/admin/content/${slug}`} className="rounded-lg bg-gold-50 px-3 py-2 text-xs font-bold text-gold-800">ویرایش</Link>
                  <Link href={`/admin/content/preview/${slug}`} className="rounded-lg border border-coffee-200 px-3 py-2 text-xs text-coffee-700">پیش‌نمایش</Link>
                </div>
                <p className="mt-3 text-[10px] text-coffee-400">
                  آخرین تغییر: {page ? new Date(page.updated_at).toLocaleString('fa-IR') : '—'}
                </p>
                {page && <div className="mt-3"><ContentPageControls slug={slug} enabled={page.is_enabled === 1} /></div>}
              </article>
            );
          })}
          <Link href="/admin/content/business" className="flex min-h-36 flex-col justify-center rounded-xl border border-dashed border-gold-400 bg-gold-50/40 p-4 transition hover:bg-gold-50">
            <strong className="text-coffee-900">اطلاعات کسب‌وکار</strong>
            <span className="mt-2 text-xs text-coffee-600">نام حقوقی، تلفن، نشانی، کدپستی و شبکه‌های اجتماعی</span>
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-coffee-200 bg-white p-5">
        <h2 className="mb-1 font-bold text-coffee-900">چک‌لیست آمادگی اطلاعات کسب‌وکار</h2>
        <p className="mb-4 text-xs leading-6 text-coffee-500">بر اساس داده‌های فعلی بررسی می‌شود؛ تکمیل این موارد به‌تنهایی تضمین تأیید اینماد یا درگاه نیست.</p>
        <div className="divide-y divide-coffee-100">
          {checklist.map((item) => (
            <Link key={item.title} href={item.href} className="flex items-center justify-between gap-4 py-3">
              <span className="text-sm text-coffee-700">{item.title}</span>
              <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold ${
                item.done ? 'bg-green-50 text-green-700' : item.review ? 'bg-gold-50 text-gold-800' : 'bg-red-50 text-red-700'
              }`}>
                {item.done ? 'کامل' : item.review ? 'نیازمند بررسی' : 'ناقص'}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Status({ page }: { page?: CmsPage }) {
  if (!page) return <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] text-red-700">نیازمند مهاجرت</span>;
  if (page.status === 'PUBLISHED' && page.is_enabled) {
    return <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] text-green-700">منتشرشده</span>;
  }
  return <span className="rounded-full bg-gold-50 px-2.5 py-1 text-[10px] text-gold-800">{page.status === 'DRAFT' ? 'پیش‌نویس' : 'غیرفعال'}</span>;
}
