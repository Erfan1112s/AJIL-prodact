import Image from 'next/image';
import Link from 'next/link';
import Container from '@/components/Container';
import { getBusinessInfo, sectionByKey, type CmsPage, type CmsSection } from '@/lib/cms/content';
import { getCategoryTree } from '@/lib/queries/categories';
import { getProducts } from '@/lib/queries/products';
import {
  ArrowLeftIcon,
  LeafIcon,
  PackageIcon,
  ShieldIcon,
  TruckIcon,
} from '@/components/icons';
import type { ProductListItem } from '@/lib/types';

const demoProducts = [
  {
    name: 'پسته اکبری ممتاز',
    category: 'پسته',
    image: '/images/products/پسته اکبری.jpg',
    price: 890000,
    weight: '۵۰۰ گرم',
  },
  {
    name: 'بادام هندی درشت',
    category: 'آجیل',
    image: '/images/products/بادام هندی.jpg',
    price: 760000,
    weight: '۵۰۰ گرم',
  },
  {
    name: 'فندق شور',
    category: 'خشکبار',
    image: '/images/products/فندق.jpg',
    price: 640000,
    weight: '۵۰۰ گرم',
  },
  {
    name: 'بادام درختی خام',
    category: 'بادام',
    image: '/images/products/بادام درختی خام.jpg',
    price: 590000,
    weight: '۵۰۰ گرم',
  },
] as const;

const demoCategories = [
  { name: 'پسته', image: '/images/products/پسته اکبری.jpg' },
  { name: 'بادام هندی', image: '/images/products/بادام هندی.jpg' },
  { name: 'فندق', image: '/images/products/فندق.jpg' },
  { name: 'بادام درختی', image: '/images/products/بادام درختی خام.jpg' },
] as const;

export default async function CmsHomePage({
  page,
  sections,
  preview = false,
}: {
  page: CmsPage;
  sections: CmsSection[];
  preview?: boolean;
}) {
  const [categoryTree, featuredProducts, allProducts, business] = await Promise.all([
    getCategoryTree(),
    getProducts({ limit: 100, featuredOnly: true }),
    getProducts({ limit: 100 }),
    getBusinessInfo(),
  ]);
  const categories = categoryTree.flatMap((category) => [
    category,
    ...category.children,
  ]);
  const categorySection = sectionByKey(sections, 'featured_categories');
  const productSection = sectionByKey(sections, 'featured_products');
  const selectedCategories = categorySection?.related_ids?.length
    ? categories.filter((category) => categorySection.related_ids?.includes(category.id))
    : categories.slice(0, 4);
  const catalogProducts = featuredProducts.length ? featuredProducts : allProducts;
  const visibleProducts = productSection?.related_ids?.length
    ? catalogProducts.filter((product) => productSection.related_ids?.includes(product.id)).slice(0, 8)
    : catalogProducts.slice(0, 8);
  const hero = sectionByKey(sections, 'hero');
  const promoSections = sections.filter(
    (section) => section.section_key === 'promo' || section.section_key.startsWith('promo_')
  );
  const infoSections = sections.filter((section) =>
    ['about_intro', 'why_choose_us', 'trust'].includes(section.section_key)
  );
  const homeContact = sectionByKey(sections, 'home_contact');

  return (
    <main className="overflow-hidden bg-[#fffdf8]">
      {preview && (
        <div className="bg-gold-100 px-4 py-2 text-center text-xs font-bold text-gold-900">
          پیش‌نمایش مدیریت — محتوای پیش‌نویس برای بازدیدکنندگان عمومی در دسترس نیست.
        </div>
      )}

      <section className="relative isolate overflow-hidden bg-[#f7f0e5]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_25%,rgba(211,165,83,0.18),transparent_35%),radial-gradient(ellipse_at_85%_85%,rgba(116,76,45,0.1),transparent_36%)]" />
        <Container className="grid items-center gap-8 pb-10 pt-9 sm:gap-12 sm:pb-16 sm:pt-14 lg:min-h-[590px] lg:grid-cols-[1fr_0.92fr] lg:gap-16 lg:py-16" measure="wide">
          <div className="relative z-10 text-center lg:text-right">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-200 bg-white/80 px-3.5 py-2 text-xs font-bold text-coffee-700 shadow-sm">
              <LeafIcon className="h-4 w-4 text-gold-700" />
              انتخابی خوش‌طعم برای هر روز
            </div>
            <h1 className="mx-auto max-w-2xl text-3xl font-black leading-[1.55] text-coffee-900 sm:text-4xl lg:mx-0 lg:text-[3.35rem] lg:leading-[1.45]">
              {hero?.title || page.title || 'طعم خوب، از انتخاب درست شروع می‌شود'}
            </h1>
            <p className="mx-auto mt-4 max-w-xl whitespace-pre-line text-sm leading-8 text-coffee-600 sm:text-base lg:mx-0">
              {hero?.body || page.introduction || 'آجیل و خشکبار مورد علاقه‌ات را پیدا کن، مشخصات و قیمت را ببین و با خیال راحت انتخاب کن.'}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href={hero?.button_url || '/products'}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-coffee-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-coffee-900/15 transition hover:-translate-y-0.5 hover:bg-coffee-800"
              >
                {hero?.button_text || 'دیدن محصولات'}
                <ArrowLeftIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-coffee-300 bg-white/70 px-6 py-3 text-sm font-bold text-coffee-800 transition hover:border-gold-500 hover:bg-white"
              >
                انتخاب از دسته‌بندی‌ها
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-xs text-coffee-600 lg:justify-start">
              <HeroPromise icon={<ShieldIcon className="h-4 w-4" />} text="مشاهده قیمت پیش از سفارش" />
              <HeroPromise icon={<PackageIcon className="h-4 w-4" />} text="انتخاب وزن و بسته‌بندی" />
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gold-300/25 blur-2xl" aria-hidden="true" />
            <div className="relative aspect-[1.08/0.82] overflow-hidden rounded-[2rem] border-[6px] border-white shadow-[0_28px_70px_rgba(74,49,28,0.2)] sm:aspect-[1.12/0.86]">
              <Image
                src={hero?.image_url || '/images/products/پسته اکبری.jpg'}
                alt={hero?.title || 'پسته اکبری و آجیل تازه'}
                fill
                priority
                unoptimized
                sizes="(max-width: 1024px) 90vw, 46vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#24180f]/75 to-transparent p-5 pt-20 text-white sm:p-7 sm:pt-24">
                <span className="text-xs text-gold-200">برای دورهمی‌های خوش‌مزه</span>
                <p className="mt-1 text-lg font-black sm:text-2xl">یک انتخاب خوب، همیشه به‌یادماندنی‌ست</p>
              </div>
            </div>
            <div className="absolute -bottom-4 right-2 flex items-center gap-3 rounded-2xl border border-white/80 bg-white px-3 py-2.5 shadow-xl sm:-right-5 sm:bottom-8 sm:px-4 sm:py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-800">
                <PackageIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-black text-coffee-900">انتخاب با سلیقهٔ شما</span>
                <span className="mt-1 block text-[10px] text-coffee-500">وزن و بسته را بررسی کنید</span>
              </span>
            </div>
            <div className="absolute -left-2 top-4 hidden h-20 w-20 overflow-hidden rounded-2xl border-4 border-white shadow-xl sm:block lg:-left-5">
              <Image src="/images/products/بادام هندی.jpg" alt="" fill sizes="80px" unoptimized className="object-cover" />
            </div>
          </div>
        </Container>
      </section>

      <section className="border-y border-coffee-100 bg-white">
        <Container className="grid grid-cols-2 gap-3 py-5 sm:grid-cols-3 sm:gap-4 sm:py-6 lg:grid-cols-4" measure="wide">
          <Benefit icon={<TruckIcon className="h-5 w-5" />} title="هزینه ارسال شفاف" text="پیش از پرداخت می‌بینید" />
          <Benefit icon={<PackageIcon className="h-5 w-5" />} title="انتخاب بسته‌بندی" text="جزئیات هر محصول را بخوانید" />
          <Benefit icon={<ShieldIcon className="h-5 w-5" />} title="پرداخت از مسیر فروشگاه" text="سفارش خود را آنلاین ثبت کنید" />
          <Benefit icon={<LeafIcon className="h-5 w-5" />} title="انتخاب متنوع" text="برای هر ذائقه، یک گزینه" />
        </Container>
      </section>

      {promoSections.map((promo) => (
        <Container key={promo.id} className="pt-8 sm:pt-10" measure="wide">
          <section className="relative overflow-hidden rounded-2xl bg-coffee-900 px-5 py-6 text-white sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-8 sm:py-7">
            <div className="absolute -left-8 -top-14 h-40 w-40 rounded-full bg-gold-500/15 blur-2xl" aria-hidden="true" />
            <div className="relative">
              {promo.title && <h2 className="text-lg font-black sm:text-xl">{promo.title}</h2>}
              {promo.body && <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-7 text-coffee-200">{promo.body}</p>}
            </div>
            {promo.button_text && (
              <Link href={promo.button_url || '/products'} className="relative mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold-400 px-5 py-2.5 text-sm font-bold text-coffee-950 transition hover:bg-gold-300 sm:mt-0">
                {promo.button_text}<ArrowLeftIcon className="h-4 w-4" />
              </Link>
            )}
          </section>
        </Container>
      ))}

      {categorySection && (
        <section className="py-12 sm:py-16">
          <Container measure="wide">
            <SectionHeading eyebrow="از کجا شروع کنیم؟" title={categorySection.title || 'دسته‌بندی‌های محبوب'} body={categorySection.body} href="/categories" />
            {selectedCategories.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-4 sm:gap-4">
                {selectedCategories.map((category, index) => (
                  <Link key={category.id} href={`/categories/${category.slug}`} className="group relative isolate aspect-[0.95/1] overflow-hidden rounded-2xl bg-coffee-800 shadow-sm transition hover:-translate-y-1 hover:shadow-xl sm:aspect-[1.05/1]">
                    <Image
                      src={category.image_url || demoCategories[index % demoCategories.length].image}
                      alt={category.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 45vw, 23vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#24180f]/80 via-[#24180f]/10 to-transparent" />
                    <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-white sm:inset-x-4 sm:bottom-4">
                      <span className="text-sm font-black sm:text-base">{category.name}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur"><ArrowLeftIcon className="h-4 w-4" /></span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-4 sm:gap-4">
                {demoCategories.map((category) => (
                  <Link key={category.name} href="/products" className="group relative isolate aspect-[0.95/1] overflow-hidden rounded-2xl bg-coffee-800">
                    <Image src={category.image} alt="" fill unoptimized sizes="(max-width: 640px) 45vw, 23vw" className="object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#24180f]/80 to-transparent" />
                    <span className="absolute inset-x-3 bottom-3 flex items-center justify-between text-white">
                      <span><span className="block text-sm font-black">{category.name}</span><span className="mt-1 block text-[9px] text-gold-100">دادهٔ نمایشی</span></span>
                      <ArrowLeftIcon className="h-4 w-4" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Container>
        </section>
      )}

      {productSection && (
        <section className="bg-[#f7f3ed] py-12 sm:py-16">
          <Container measure="wide">
            <SectionHeading eyebrow="انتخاب‌های فروشگاه" title={productSection.title || 'محصولات پیشنهادی'} body={productSection.body} href="/products" />
            {visibleProducts.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                {visibleProducts.map((product) => <RealProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <>
                <div className="mb-4 mt-6 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-xs leading-6 text-gold-900 sm:mt-8">
                  این محصولات و قیمت‌ها صرفاً نمونهٔ نمایشی هستند؛ پیش از فروش، اطلاعات واقعی را در بخش محصولات وارد کنید.
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                  {demoProducts.map((product) => <DemoProductCard key={product.name} product={product} />)}
                </div>
              </>
            )}
          </Container>
        </section>
      )}

      {infoSections.length > 0 && (
        <section className="py-12 sm:py-16">
          <Container measure="wide">
            <div className="grid gap-4 md:grid-cols-3">
              {infoSections.map((section, index) => (
                <article key={section.id} className="rounded-2xl border border-coffee-100 bg-white p-5 shadow-[0_8px_24px_rgba(52,38,26,0.04)] sm:p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-50 text-gold-800">
                    {index === 0 ? <LeafIcon className="h-5 w-5" /> : index === 1 ? <ShieldIcon className="h-5 w-5" /> : <PackageIcon className="h-5 w-5" />}
                  </span>
                  <h2 className="mt-4 text-base font-black text-coffee-900">{section.title}</h2>
                  {section.body && <p className="mt-2 whitespace-pre-line text-sm leading-7 text-coffee-600">{section.body}</p>}
                </article>
              ))}
            </div>
          </Container>
        </section>
      )}

      {homeContact && (
        <section className="pb-12 sm:pb-16">
          <Container measure="wide">
            <div className="flex flex-col gap-5 rounded-2xl border border-coffee-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <h2 className="text-lg font-black text-coffee-900">{homeContact.title}</h2>
                {homeContact.body && <p className="mt-2 text-sm leading-7 text-coffee-600">{homeContact.body}</p>}
                {business.business_phone && <a className="mt-2 inline-block text-sm font-bold text-gold-800" href={`tel:${business.business_phone}`}>{business.business_phone}</a>}
              </div>
              <Link href={homeContact.button_url || '/contact'} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-coffee-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-coffee-800">
                {homeContact.button_text || 'ارتباط با پشتیبانی'}<ArrowLeftIcon className="h-4 w-4" />
              </Link>
            </div>
          </Container>
        </section>
      )}

      <section className="bg-[#eee4d5] py-10 sm:py-12">
        <Container className="grid items-center gap-6 sm:grid-cols-[1fr_auto]" measure="wide">
          <div>
            <p className="text-xs font-bold text-gold-800">یک خرید ساده و روشن</p>
            <h2 className="mt-2 text-xl font-black text-coffee-900 sm:text-2xl">از انتخاب تا ثبت سفارش، قدم‌به‌قدم</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-coffee-600">محصول را انتخاب کن، وزن و قیمت را بررسی کن و مبلغ نهایی را پیش از پرداخت ببین.</p>
          </div>
          <Link href="/products" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-coffee-900 shadow-sm transition hover:bg-gold-50">
            شروع خرید<ArrowLeftIcon className="h-4 w-4" />
          </Link>
        </Container>
      </section>
    </main>
  );
}

function HeroPromise({ icon, text }: { icon: React.ReactNode; text: string }) {
  return <span className="inline-flex items-center gap-2"><span className="text-gold-800">{icon}</span>{text}</span>;
}

function Benefit({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-800 sm:h-10 sm:w-10">{icon}</span>
      <span><span className="block text-xs font-black text-coffee-900 sm:text-sm">{title}</span><span className="mt-1 block text-[10px] leading-5 text-coffee-500 sm:text-xs">{text}</span></span>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  body,
  href,
}: {
  eyebrow: string;
  title: string;
  body: string | null;
  href: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold text-gold-800 sm:text-xs">{eyebrow}</p>
        <h2 className="mt-1 text-xl font-black text-coffee-900 sm:text-2xl">{title}</h2>
        {body && <p className="mt-2 max-w-2xl whitespace-pre-line text-xs leading-6 text-coffee-500 sm:text-sm sm:leading-7">{body}</p>}
      </div>
      <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-coffee-700 hover:text-gold-800 sm:text-sm">مشاهده همه<ArrowLeftIcon className="h-3.5 w-3.5" /></Link>
    </div>
  );
}

function RealProductCard({ product }: { product: ProductListItem }) {
  const variant = product.variants[0];
  return (
    <Link href={`/products/${product.slug}`} className="group min-w-0 overflow-hidden rounded-2xl border border-coffee-100 bg-white transition hover:-translate-y-1 hover:border-gold-300 hover:shadow-xl">
      <div className="relative aspect-square overflow-hidden bg-[#f0e9df]">
        {product.primary_image ? (
          <Image src={product.primary_image.url} alt={product.primary_image.alt || product.name} fill unoptimized sizes="(max-width: 640px) 46vw, (max-width: 1024px) 48vw, 24vw" className="object-cover transition duration-500 group-hover:scale-105" />
        ) : <DemoImage src="/images/products/پسته اکبری.jpg" alt={product.name} />}
        {product.is_featured === 1 && <span className="absolute right-2 top-2 rounded-full bg-gold-400 px-2.5 py-1 text-[9px] font-black text-coffee-950 sm:right-3 sm:top-3 sm:text-[10px]">منتخب</span>}
      </div>
      <div className="p-3 sm:p-4">
        <span className="text-[10px] text-coffee-500 sm:text-xs">{product.category.name}</span>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-xs font-black leading-5 text-coffee-900 sm:text-sm sm:leading-6">{product.name}</h3>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-coffee-100 pt-3">
          <span className="min-w-0"><span className="block text-[9px] text-coffee-500">شروع از</span><strong className="fa-num text-sm text-coffee-900 sm:text-base">{product.min_price.toLocaleString('fa-IR')} <small className="text-[9px] font-normal">تومان</small></strong></span>
          {variant && <span className="text-[9px] text-coffee-500 sm:text-[10px]">{variant.weight_gram >= 1000 ? `${variant.weight_gram / 1000} کیلو` : `${variant.weight_gram} گرم`}</span>}
        </div>
      </div>
    </Link>
  );
}

function DemoProductCard({ product }: { product: (typeof demoProducts)[number] }) {
  return (
    <Link href="/products" className="group min-w-0 overflow-hidden rounded-2xl border border-coffee-100 bg-white transition hover:-translate-y-1 hover:border-gold-300 hover:shadow-xl">
      <div className="relative aspect-square overflow-hidden bg-[#f0e9df]">
        <DemoImage src={product.image} alt={product.name} />
        <span className="absolute right-2 top-2 rounded-full border border-white/80 bg-white/90 px-2 py-1 text-[9px] font-bold text-coffee-700">نمونه</span>
      </div>
      <div className="p-3 sm:p-4">
        <span className="text-[10px] text-coffee-500 sm:text-xs">{product.category}</span>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-xs font-black leading-5 text-coffee-900 sm:text-sm sm:leading-6">{product.name}</h3>
        <div className="mt-3 flex items-end justify-between gap-1 border-t border-coffee-100 pt-3">
          <span className="min-w-0"><span className="block text-[9px] text-coffee-500">قیمت نمونه</span><strong className="fa-num text-sm text-coffee-900 sm:text-base">{product.price.toLocaleString('fa-IR')} <small className="text-[9px] font-normal">تومان</small></strong></span>
          <span className="shrink-0 text-[9px] text-coffee-500 sm:text-[10px]">{product.weight}</span>
        </div>
      </div>
    </Link>
  );
}

function DemoImage({ src, alt }: { src: string; alt: string }) {
  return <Image src={src} alt={alt} fill unoptimized sizes="(max-width: 640px) 46vw, (max-width: 1024px) 48vw, 24vw" className="object-cover transition duration-500 group-hover:scale-105" />;
}
