import { notFound } from 'next/navigation';
import { getAdminCmsPage } from '@/lib/cms/content';
import CmsPublicPage from '@/components/CmsPublicPage';
import CmsHomePage from '@/components/CmsHomePage';

export default async function CmsPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getAdminCmsPage(slug);
  if (!data) notFound();
  if (slug === 'home') {
    return <CmsHomePage page={data.page} sections={data.sections.filter((section) => section.is_enabled === 1)} preview />;
  }
  return <CmsPublicPage page={data.page} sections={data.sections.filter((section) => section.is_enabled === 1)} preview />;
}
