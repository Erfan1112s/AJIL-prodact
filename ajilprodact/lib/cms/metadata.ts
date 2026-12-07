import type { Metadata } from 'next';
import { getCmsPublicState } from './content';

export async function getCmsMetadata(
  slug: string,
  fallbackTitle: string
): Promise<Metadata> {
  const result = await getCmsPublicState(slug);
  if (result.state !== 'published') {
    return {
      title: fallbackTitle,
      robots: { index: false, follow: false },
    };
  }

  const title = result.page.seo_title || result.page.title;
  const description =
    result.page.seo_description || result.page.introduction || undefined;
  const canonical = result.page.canonical_url || (slug === 'home' ? '/' : `/${slug}`);
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: result.page.robots_index === 1, follow: true },
    openGraph: {
      type: 'website',
      locale: 'fa_IR',
      title,
      ...(description ? { description } : {}),
      url: canonical,
      ...(result.page.og_image_url ? { images: [result.page.og_image_url] } : {}),
    },
  };
}
