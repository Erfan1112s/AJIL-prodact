import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('terms', 'قوانین و مقررات خرید');
}

export default function TermsPage() {
  return <CmsRouteContent slug="terms" fallbackTitle="قوانین و مقررات خرید" />;
}
