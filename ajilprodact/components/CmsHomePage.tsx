import Image from 'next/image';
import Link from 'next/link';
import Container from '@/components/Container';
import ProductCard from '@/components/ProductCard';
import { getBusinessInfo, sectionByKey, type CmsPage, type CmsSection } from '@/lib/cms/content';
import { getCategoryTree } from '@/lib/queries/categories';
import { getProducts } from '@/lib/queries/products';
import { ArrowLeftIcon } from '@/components/icons';

export default async function CmsHomePage({
  page,
  sections,
}: {
  page: CmsPage;
  sections: CmsSection[];
}) {
  const [categoryTree, business] = await Promise.all([
    getCategoryTree(),
    getBusinessInfo(),
  ]);
  const flatten = (nodes: typeof categoryTree): typeof categoryTree =>
    nodes.flatMap((node) => [node, ...flatten(node.children)]);
  const allCategories = flatten(categoryTree);
  const categoriesSection = sectionByKey(sections, 'featured_categories');
  const selectedCategories = categoriesSection?.related_ids?.length
    ? allCategories.filter((category) => categoriesSection.related_ids?.includes(category.id))
    : categoryTree.slice(0, 4);
  const productsSection = sectionByKey(sections, 'featured_products');
  const featuredProducts = productsSection?.related_ids?.length
    ? await getProducts({ limit: 8, productIds: productsSection.related_ids })
    : await getProducts({ limit: 8, featuredOnly: true });

  const hero = sectionByKey(sections, 'hero');
  const promo = sectionByKey(sections, 'promo');
  const intro = sectionByKey(sections, 'about_intro');
  const why = sectionByKey(sections, 'why_choose_us');
  const trust = sectionByKey(sections, 'trust');
  const homeContact = sectionByKey(sections, 'home_contact');

  return (
    <main className="min-h-screen">
      {hero && (
        <section className="relative overflow-hidden bg-gradient-to-br from-gold-50 via-cream-50 to-cream-100">
          <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2" measure="wide">
            <div>
              <span className="inline-flex rounded-full border border-gold-200 bg-white px-3 py-1.5 text-xs font-bold text-gold-800">AJILAK • فروشگاه آنلاین</span>
              <h1 className="mt-5 text-3xl font-black leading-[1.5] text-coffee-900 sm:text-5xl">
                {hero.title || page.title}
              </h1>
              <p className="mt-4 whitespace-pre-line text-sm leading-8 text-coffee-600 sm:text-base">
                {hero.body || page.introduction}
              </p>
              {hero.button_text && (
                <Link href={hero.button_url || '/products'} className="mt-7 inline-flex items-center gap-2 rounded-xl btn-gold px-6 py-3.5">
                  {hero.button_text}<ArrowLeftIcon className="h-4 w-4" />
                </Link>
              )}
            </div>
            {hero.image_url && (
              <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-[2rem] border-4 border-white shadow-2xl">
                <Image src={hero.image_url} alt={hero.title || page.title} fill unoptimized priority sizes="(max-width: 1024px) 90vw, 45vw" className="object-cover" />
              </div>
            )}
          </Container>
        </section>
      )}

      {promo && (
        <Container className="pt-8">
          <section className="rounded-2xl border border-gold-200 bg-gold-50 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div>
              <h2 className="font-bold text-coffee-900">{promo.title}</h2>
              {promo.body && <p className="mt-1 whitespace-pre-line text-sm leading-7 text-coffee-700">{promo.body}</p>}
            </div>
            {promo.button_text && (
              <Link href={promo.button_url || '/products'} className="mt-4 inline-flex shrink-0 rounded-xl btn-gold px-4 py-2.5 text-sm sm:mt-0">
                {promo.button_text}
              </Link>
            )}
          </section>
        </Container>
      )}

      {categoriesSection && (
        <section className="py-12 sm:py-16">
          <Container>
            <SectionHeading title={categoriesSection.title} body={categoriesSection.body} href="/categories" />
            <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
              {selectedCategories.map((category) => (
                <Link key={category.id} href={`/categories/${category.slug}`} className="rounded-2xl border border-coffee-200 bg-white p-5 transition hover:-translate-y-1 hover:border-gold-400 hover:shadow-lg">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-lg font-black text-gold-800">{category.name[0]}</span>
                  <h3 className="mt-3 font-bold text-coffee-900">{category.name}</h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs text-gold-700">مشاهده محصولات <ArrowLeftIcon className="h-3 w-3" /></span>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {productsSection && (
        <section className="bg-cream-100/70 py-12 sm:py-16">
          <Container>
            <SectionHeading title={productsSection.title} body={productsSection.body} href="/products" />
            {featuredProducts.length ? (
              <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {featuredProducts.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 4} />)}
              </div>
            ) : (
              <p className="mt-8 rounded-xl bg-white p-5 text-sm text-coffee-500">محصول فعالی برای نمایش ثبت نشده است.</p>
            )}
          </Container>
        </section>
      )}

      {(intro || why) && (
        <section className="py-12 sm:py-16">
          <Container className="grid gap-4 md:grid-cols-2">
            {[intro, why].filter((section): section is CmsSection => Boolean(section)).map((section) => (
              <article key={section.id} className="rounded-2xl border border-coffee-200 bg-white p-6">
                <h2 className="text-xl font-black text-coffee-900">{section.title}</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-8 text-coffee-600">{section.body}</p>
                {section.button_text && <Link href={section.button_url || '/about'} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-gold-800">{section.button_text}<ArrowLeftIcon className="h-4 w-4" /></Link>}
              </article>
            ))}
          </Container>
        </section>
      )}

      {trust && (
        <section className="py-8">
          <Container>
            <article className="rounded-3xl bg-coffee-900 p-7 text-cream-50 sm:p-10">
              <h2 className="text-2xl font-black">{trust.title}</h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-8 text-coffee-200">{trust.body}</p>
            </article>
          </Container>
        </section>
      )}

      {homeContact && (
        <section className="py-12">
          <Container>
            <div className="flex flex-col gap-4 rounded-2xl border border-coffee-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-coffee-900">{homeContact.title}</h2>
                <p className="mt-1 text-sm text-coffee-600">{homeContact.body}</p>
                {business.business_phone && <a className="mt-2 inline-block text-sm font-bold text-gold-800" href={`tel:${business.business_phone}`}>{business.business_phone}</a>}
              </div>
              {homeContact.button_text && <Link href={homeContact.button_url || '/contact'} className="rounded-xl btn-gold px-5 py-3 text-sm">{homeContact.button_text}</Link>}
            </div>
          </Container>
        </section>
      )}
    </main>
  );
}

function SectionHeading({ title, body, href }: { title: string; body: string | null; href: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-black text-coffee-900 sm:text-2xl">{title}</h2>
        {body && <p className="mt-2 max-w-2xl text-sm leading-7 text-coffee-500">{body}</p>}
      </div>
      <Link href={href} className="shrink-0 text-xs font-bold text-gold-800">همه موارد ←</Link>
    </div>
  );
}
