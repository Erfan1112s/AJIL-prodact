import Link from 'next/link';
import { getBusinessInfo, getPublishedCmsPage, sectionByKey } from '@/lib/cms/content';
import { MapPinIcon, PhoneIcon } from '@/components/icons';

export default async function Footer() {
  const [business, home] = await Promise.all([
    getBusinessInfo(),
    getPublishedCmsPage('home'),
  ]);
  const footerContent = home ? sectionByKey(home.sections, 'footer_content') : undefined;
  const description = footerContent?.body || business.business_description;
  const socialLinks = [
    { label: 'اینستاگرام', href: business.instagram_url },
    { label: 'تلگرام', href: business.telegram_url },
    { label: 'واتساپ', href: business.whatsapp_url },
  ].filter((item) => item.href && isHttpUrl(item.href));

  return (
    <footer className="mt-20 bg-coffee-900 text-coffee-300" aria-label="پاورقی سایت">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-600 text-lg font-black text-coffee-900">آ</div>
              <span className="text-lg font-black text-cream-50">{business.business_name || 'فروشگاه آنلاین'}</span>
            </div>
            {description && <p className="max-w-lg whitespace-pre-line text-sm leading-7 text-coffee-400">{description}</p>}
            {socialLinks.length > 0 && (
              <nav aria-label="شبکه‌های اجتماعی" className="mt-4 flex flex-wrap gap-4 text-sm">
                {socialLinks.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="text-gold-300 hover:text-gold-100">{item.label}</a>)}
              </nav>
            )}
          </div>

          <div>
            <h2 className="mb-4 text-sm font-bold text-gold-400">دسترسی سریع</h2>
            <ul className="space-y-2 text-sm">
              <FooterLink href="/products">همه محصولات</FooterLink>
              <FooterLink href="/categories">دسته‌بندی‌ها</FooterLink>
              <FooterLink href="/about">درباره ما</FooterLink>
              <FooterLink href="/contact">تماس با ما</FooterLink>
              <FooterLink href="/terms">قوانین خرید</FooterLink>
              <FooterLink href="/shipping">شرایط ارسال</FooterLink>
              <FooterLink href="/returns">شرایط مرجوعی</FooterLink>
              <FooterLink href="/privacy">حریم خصوصی</FooterLink>
            </ul>
          </div>

          {(business.business_phone || business.mobile_number || business.business_address || business.business_email) && (
            <div>
              <h2 className="mb-4 text-sm font-bold text-gold-400">تماس</h2>
              <ul className="space-y-3 text-sm">
                {business.business_phone && <ContactLine icon={<PhoneIcon className="h-4 w-4" />} href={`tel:${business.business_phone}`} value={business.business_phone} />}
                {business.mobile_number && <ContactLine icon={<PhoneIcon className="h-4 w-4" />} href={`tel:${business.mobile_number}`} value={business.mobile_number} />}
                {business.business_email && <ContactLine icon={<span aria-hidden="true">@</span>} href={`mailto:${business.business_email}`} value={business.business_email} />}
                {business.business_address && <li className="flex items-start gap-2"><MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" /><span className="leading-6 text-coffee-400">{business.business_address}</span></li>}
              </ul>
            </div>
          )}
        </div>

        <div className="divider-gold mt-10 mb-6 opacity-30" />
        <div className="text-center text-xs text-coffee-500">
          {business.business_name ? `© ${new Date().getFullYear()} ${business.business_name}` : `© ${new Date().getFullYear()} فروشگاه آنلاین`} — تمامی حقوق محفوظ است
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <li><Link href={href} className="text-coffee-400 transition-colors hover:text-gold-400">{children}</Link></li>;
}

function ContactLine({ icon, href, value }: { icon: React.ReactNode; href: string; value: string }) {
  return <li className="flex items-start gap-2"><span className="mt-0.5 text-gold-400">{icon}</span><a href={href} className="break-all text-coffee-400 transition-colors hover:text-gold-400">{value}</a></li>;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
