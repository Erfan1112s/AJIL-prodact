import Container from '@/components/Container';
import CmsPublicPage from '@/components/CmsPublicPage';
import CmsHomePage from '@/components/CmsHomePage';
import { getCmsPublicState } from '@/lib/cms/content';

export default async function CmsRouteContent({
  slug,
  fallbackTitle,
}: {
  slug: string;
  fallbackTitle: string;
}) {
  const result = await getCmsPublicState(slug);
  if (result.state === 'published') {
    if (slug === 'home') {
      return <CmsHomePage page={result.page} sections={result.sections} />;
    }
    return <CmsPublicPage page={result.page} sections={result.sections} />;
  }
  return (
    <main className="min-h-[55vh] bg-cream-50">
      <Container className="py-16">
        <div className="mx-auto max-w-2xl rounded-2xl border border-coffee-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-black text-coffee-900">
            {fallbackTitle}
          </h1>
          <p className="mt-4 text-sm leading-7 text-coffee-600">
            محتوای این صفحه هنوز توسط مدیریت فروشگاه تکمیل و منتشر نشده است.
          </p>
        </div>
      </Container>
    </main>
  );
}
