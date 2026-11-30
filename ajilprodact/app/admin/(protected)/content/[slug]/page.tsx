import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAdminCmsPage } from '@/lib/cms/content';
import CmsPageEditor from './CmsPageEditor';

export const metadata: Metadata = {
  title: 'ویرایش محتوای سایت',
  robots: { index: false, follow: false },
};

export default async function CmsEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getAdminCmsPage(slug);
  if (!data) notFound();

  const initialSections = data.sections.map((section) => ({
    sectionKey: section.section_key,
    title: section.title,
    body: section.body ?? '',
    imageUrl: section.image_url ?? '',
    buttonText: section.button_text ?? '',
    buttonUrl: section.button_url ?? '',
    relatedIds: parseRelatedIds(section.related_ids),
    displayOrder: section.display_order,
    isEnabled: section.is_enabled === 1,
  }));

  return <CmsPageEditor page={data.page} sections={initialSections} />;
}

function parseRelatedIds(value: number[] | string | null): number[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed) && parsed.every(Number.isSafeInteger)) {
      return parsed as number[];
    }
  } catch {
    return [];
  }
  return [];
}
