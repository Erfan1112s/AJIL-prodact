import Image from 'next/image';
import Link from 'next/link';
import Container from '@/components/Container';
import type { CmsPage, CmsSection } from '@/lib/cms/content';
import CmsRichText from '@/components/CmsRichText';

export default function CmsPublicPage({
  page,
  sections,
  preview = false,
}: {
  page: CmsPage;
  sections: CmsSection[];
  preview?: boolean;
}) {
  return (
    <main className="min-h-screen bg-cream-50">
      <div className="border-b border-coffee-200 bg-cream-100">
        <Container className="py-3 text-sm text-coffee-600">
          <Link href="/" className="hover:text-gold-700">خانه</Link>
          <span className="mx-2 text-coffee-400">/</span>
          <span className="text-coffee-900">{page.title}</span>
        </Container>
      </div>
      {preview && (
        <div className="bg-gold-100 px-4 py-2 text-center text-xs font-bold text-gold-900">
          پیش‌نمایش مدیریت — محتوای پیش‌نویس برای بازدیدکنندگان عمومی در دسترس نیست.
        </div>
      )}
      <section className="border-b border-coffee-100 bg-gradient-to-b from-gold-50/70 to-cream-50">
        <Container className="py-10 sm:py-14">
          <h1 className="text-3xl font-black leading-relaxed text-coffee-900 sm:text-4xl">{page.title}</h1>
          {page.introduction && (
            <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-8 text-coffee-600 sm:text-base">
              {page.introduction}
            </p>
          )}
          {page.page_type === 'TERMS' && page.published_at && (
            <p className="mt-3 text-xs text-coffee-500">
              آخرین به‌روزرسانی: {new Date(page.published_at).toLocaleDateString('fa-IR')}
            </p>
          )}
        </Container>
      </section>
      <Container className="space-y-5 py-10">
        {sections.map((section) => (
          <article key={section.id} className="overflow-hidden rounded-2xl border border-coffee-200 bg-white shadow-sm">
            {section.image_url && (
              <div className="relative aspect-[16/7] w-full bg-cream-100">
                <Image
                  src={section.image_url}
                  alt={section.title || page.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 1100px"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-5 sm:p-7">
              {section.title && <h2 className="text-xl font-bold text-coffee-900">{section.title}</h2>}
              {section.body && <div className="mt-3"><CmsRichText text={section.body} /></div>}
              {section.button_text && section.button_url && (
                <Link
                  href={section.button_url}
                  className="mt-5 inline-flex rounded-xl btn-gold px-5 py-3 text-sm"
                >
                  {section.button_text}
                </Link>
              )}
            </div>
          </article>
        ))}
        {!sections.length && (
          <div className="rounded-2xl border border-coffee-200 bg-white p-8 text-center text-sm text-coffee-500">
            محتوای این صفحه هنوز تکمیل نشده است.
          </div>
        )}
      </Container>
    </main>
  );
}
