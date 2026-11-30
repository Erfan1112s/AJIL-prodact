// app/page.tsx
// صفحه اصلی با Hero طلایی

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getFeaturedProducts } from '@/lib/queries/products';
import { getCategoryTree } from '@/lib/queries/categories';
import ProductCard from '@/components/ProductCard';
import Container from '@/components/Container';
import {
  ArrowLeftIcon,
  LeafIcon,
  ShieldIcon,
  TruckIcon,
} from '@/components/icons';
import CmsHomePage from '@/components/CmsHomePage';
import { getBusinessInfo, getCmsPublicState } from '@/lib/cms/content';

const homeTitle = 'خرید آنلاین آجیل، پسته و خشکبار تازه';
const homeDescription =
  'خرید آنلاین پسته، بادام، فندق، آجیل و خشکبار با امکان انتخاب وزن و بسته‌بندی. محصولات منتخب و مشخصات هر محصول را ببینید و سفارش خود را ثبت کنید.';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPublicState('home');
  if (cms.state === 'published') {
    const title = cms.page.seo_title || cms.page.title;
    const description = cms.page.seo_description || cms.page.introduction || homeDescription;
    return {
      title,
      description,
      alternates: { canonical: cms.page.canonical_url || '/' },
      robots: { index: cms.page.robots_index === 1, follow: true },
      openGraph: {
        type: 'website',
        locale: 'fa_IR',
        title,
        description,
        url: cms.page.canonical_url || '/',
        ...(cms.page.og_image_url ? { images: [cms.page.og_image_url] } : {}),
      },
      twitter: { card: 'summary_large_image', title, description },
    };
  }
  return {
    title: homeTitle,
    description: homeDescription,
    alternates: { canonical: '/' },
    robots: { index: cms.state === 'missing', follow: true },
    openGraph: {
      type: 'website',
      locale: 'fa_IR',
      title: homeTitle,
      description: homeDescription,
      url: '/',
    },
    twitter: { card: 'summary_large_image', title: homeTitle, description: homeDescription },
  };
}

export default async function HomePage() {
  const cms = await getCmsPublicState('home');
  if (cms.state === 'published') {
    const business = await getBusinessInfo();
    const siteUrl = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '');
    const organization = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: business.business_name || 'AJILAK',
      ...(siteUrl ? { '@id': `${siteUrl}/#organization`, url: siteUrl } : {}),
      ...(business.business_phone ? { telephone: business.business_phone } : {}),
      ...(business.business_address ? { address: business.business_address } : {}),
    };
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, '\\u003c') }}
        />
        <CmsHomePage page={cms.page} sections={cms.sections} />
      </>
    );
  }
  if (cms.state === 'unpublished') {
    return <main className="p-12 text-center text-coffee-700">صفحه اصلی موقتاً در دسترس نیست.</main>;
  }

  const [featured, categories] = await Promise.all([
    getFeaturedProducts(4),
    getCategoryTree(),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '');
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'آجیل و خشکبار',
      ...(siteUrl ? { '@id': `${siteUrl}/#organization`, url: siteUrl } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'آجیل و خشکبار',
      inLanguage: 'fa-IR',
      ...(siteUrl ? { url: siteUrl } : {}),
      ...(siteUrl
        ? { publisher: { '@id': `${siteUrl}/#organization` } }
        : {}),
    },
  ];

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-gold-50 via-cream-50 to-cream-50">
        <div className="absolute inset-0 bg-dotted-gold opacity-70" aria-hidden="true" />

        <div
          className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-gold-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute top-20 -left-32 w-80 h-80 rounded-full bg-coffee-200/30 blur-3xl"
          aria-hidden="true"
        />

        <Container className="relative py-10 sm:py-16 lg:py-20" measure="wide">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="text-center lg:text-right">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-300 bg-white/90 px-4 py-2 text-xs font-semibold text-gold-800 shadow-sm">
                <LeafIcon className="h-4 w-4" />
                انتخابی خوش‌طعم برای هر روز
              </div>

              <h1 className="mb-5 text-3xl font-black leading-[1.45] text-coffee-900 sm:text-4xl lg:text-5xl">
                خرید آنلاین
                <span className="text-gradient-gold"> آجیل و خشکبار </span>
                برای خانه و هدیه
              </h1>

              <p className="mx-auto mb-7 max-w-2xl text-sm leading-8 text-coffee-600 sm:text-base lg:mx-0">
                پسته، بادام، فندق و دیگر خوراکی‌های محبوب را ببینید، وزن و
                بسته‌بندی هر محصول را بررسی کنید و متناسب با سلیقه‌تان انتخاب
                کنید. مشخصات و قیمت محصولات پیش از ثبت سفارش در دسترس شماست.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <Link
                  href="/products"
                  className="group inline-flex items-center gap-2 rounded-xl btn-gold shimmer-line px-7 py-3.5"
                >
                  دیدن محصولات و قیمت‌ها
                  <ArrowLeftIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                </Link>

                <Link
                  href="/categories"
                  className="inline-flex items-center gap-2 rounded-xl border border-coffee-200 bg-white px-6 py-3.5 font-medium text-coffee-800 transition-colors hover:border-gold-500 hover:text-gold-700"
                >
                  دسته‌بندی آجیل و خشکبار
                </Link>
              </div>

              <div className="mt-9 grid grid-cols-3 gap-3 sm:max-w-xl">
                <HeroStat
                  icon={<ShieldIcon className="h-5 w-5" />}
                  label="مشخصات شفاف محصول"
                />
                <HeroStat
                  icon={<TruckIcon className="h-5 w-5" />}
                  label="ارسال به سراسر کشور"
                />
                <HeroStat
                  icon={<LeafIcon className="h-5 w-5" />}
                  label="انتخاب وزن و بسته‌بندی"
                />
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div
                className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-gold-300/50 via-transparent to-coffee-200/50 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-coffee-900 shadow-[0_30px_80px_rgba(52,38,26,0.2)]">
                <Image
                  src="/images/products/پسته اکبری.jpg"
                  alt="پسته اکبری برای خرید آنلاین آجیل و خشکبار"
                  width={900}
                  height={900}
                  priority
                  sizes="(max-width: 1024px) 90vw, 45vw"
                  className="aspect-[1.08/1] w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-coffee-900/95 via-coffee-900/60 to-transparent p-6 pt-20 text-white sm:p-8 sm:pt-24">
                  <span className="mb-2 inline-flex rounded-full border border-gold-200/40 bg-gold-400/15 px-3 py-1 text-xs font-semibold text-gold-100">
                    از انتخاب‌های محبوب
                  </span>
                  <p className="text-xl font-black sm:text-2xl">
                    پسته و آجیل برای دورهمی‌های شما
                  </p>
                  <Link
                    href="/categories/ajil"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-gold-200 transition-colors hover:text-white"
                  >
                    دیدن محصولات آجیل
                    <ArrowLeftIcon className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* دسته‌بندی‌ها */}
      <section className="py-14">
        <Container>
          <SectionHeader
            title="دسته‌بندی آجیل و خشکبار"
            desc="از میان دسته‌های متنوع، محصول دلخواهتان را آسان‌تر پیدا کنید"
            href="/categories"
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group relative p-5 rounded-2xl bg-gradient-to-br from-white to-gold-50/50 border border-coffee-200 hover:border-gold-400 transition-all card-warm"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-coffee-900 flex items-center justify-center mb-3 text-xl font-bold shadow-lg shadow-gold-500/20">
                  {cat.name.charAt(0)}
                </div>
                <h3 className="font-bold text-coffee-900 mb-1 group-hover:text-gold-700 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-coffee-500 fa-num">
                  {cat.children.length > 0
                    ? `${cat.children.length.toLocaleString('fa-IR')} دسته فرعی`
                    : 'مشاهده محصولات'}
                </p>
                <ArrowLeftIcon className="absolute top-5 left-5 w-4 h-4 text-coffee-300 group-hover:text-gold-600 group-hover:-translate-x-1 transition-all" />
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-16">
        <Container measure="wide">
          <div className="grid gap-8 rounded-3xl border border-coffee-100 bg-white p-6 shadow-[0_18px_50px_rgba(52,38,26,0.06)] sm:p-10 lg:grid-cols-[1fr_0.8fr] lg:gap-12">
            <div>
              <span className="text-xs font-bold text-gold-700">
                راهنمای انتخاب
              </span>
              <h2 className="mt-2 text-2xl font-black leading-relaxed text-coffee-900 sm:text-3xl">
                خرید آجیل و خشکبار متناسب با سلیقه شما
              </h2>
              <p className="mt-4 text-sm leading-8 text-coffee-600">
                برای خرید آجیل آنلاین، ابتدا دسته محصول موردنظرتان را انتخاب
                کنید؛ سپس در صفحه هر محصول، وزن، نوع بسته‌بندی و قیمت را با هم
                مقایسه کنید. در این فروشگاه می‌توانید پسته، بادام درختی، بادام
                هندی، فندق و تخمه را در دسته‌بندی‌های مربوط به خود پیدا کنید.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex items-center gap-2 font-bold text-gold-800 transition-colors hover:text-coffee-900"
              >
                مقایسه محصولات آجیل و خشکبار
                <ArrowLeftIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-3">
              <details className="group rounded-2xl border border-coffee-100 bg-cream-50 p-4 open:border-gold-300">
                <summary className="cursor-pointer list-none font-bold text-coffee-900 marker:hidden">
                  چطور وزن و قیمت محصول را مقایسه کنم؟
                </summary>
                <p className="mt-3 text-sm leading-7 text-coffee-600">
                  وارد صفحه محصول شوید تا وزن‌های موجود، بسته‌بندی و قیمت هر
                  گزینه را پیش از افزودن به سبد خرید بررسی کنید.
                </p>
              </details>
              <details className="group rounded-2xl border border-coffee-100 bg-cream-50 p-4 open:border-gold-300">
                <summary className="cursor-pointer list-none font-bold text-coffee-900 marker:hidden">
                  از کجا محصول موردنظرم را پیدا کنم؟
                </summary>
                <p className="mt-3 text-sm leading-7 text-coffee-600">
                  از بخش دسته‌بندی‌ها، گروه‌هایی مانند آجیل، خشکبار و پک هدیه
                  را انتخاب کنید یا همه محصولات را یکجا ببینید.
                </p>
              </details>
            </div>
          </div>
        </Container>
      </section>

      {/* محصولات منتخب */}
      <section className="py-14 bg-cream-100/60">
        <Container>
          <SectionHeader
            title="محصولات منتخب"
            desc="برترین انتخاب‌ها برای تجربه خرید آرام و مطمئن"
            href="/products"
            linkText="همه محصولات"
          />

          {featured.length === 0 ? (
            <p className="text-center text-coffee-500 py-12">
              هنوز محصولی ثبت نشده است.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
              {featured.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 4}
                />
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* NFC */}
      <section className="py-14">
        <Container>
          <div className="rounded-3xl bg-gradient-to-br from-coffee-800 to-coffee-900 text-cream-100 p-8 sm:p-12 overflow-hidden relative border border-gold-700/30">
            <div
              className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-gold-500/15 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs mb-4">
                شناسنامه دیجیتال
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mb-3 text-cream-50">
                هر بسته، با تاریخ و کیفیت کامل
              </h2>
              <p className="text-cream-200/85 leading-7">
                با تکنولوژی NFC، تاریخ برداشت، برشته‌کاری، بچ تولید و امتیاز
                تازگی هر محصول به‌صورت دقیق روی بسته آمده و برای شما قابل
                بررسی است.
              </p>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}

function HeroStat({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-coffee-700">
      <div className="w-11 h-11 rounded-xl bg-white border border-gold-200 shadow-sm flex items-center justify-center text-gold-600">
        {icon}
      </div>
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}

function SectionHeader({
  title,
  desc,
  href,
  linkText = 'مشاهده همه',
}: {
  title: string;
  desc?: string;
  href: string;
  linkText?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-coffee-900">
          {title}
        </h2>
        {desc && <p className="text-sm text-coffee-500 mt-1.5">{desc}</p>}
      </div>
      <Link
        href={href}
        className="group inline-flex items-center gap-2 text-sm text-coffee-700 hover:text-gold-700 transition-colors"
      >
        {linkText}
        <ArrowLeftIcon className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
      </Link>
    </div>
  );
}