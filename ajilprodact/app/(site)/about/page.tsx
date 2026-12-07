import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('about', 'درباره ما');
}

export default function AboutPage() {
  return <CmsRouteContent slug="about" fallbackTitle="درباره ما" />;
}
