import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('privacy', 'سیاست حریم خصوصی');
}

export default function PrivacyPage() {
  return <CmsRouteContent slug="privacy" fallbackTitle="سیاست حریم خصوصی" />;
}
