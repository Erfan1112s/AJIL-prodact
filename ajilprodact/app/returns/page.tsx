import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('returns', 'شرایط بازگشت و مرجوعی کالا');
}

export default function ReturnsPage() {
  return <CmsRouteContent slug="returns" fallbackTitle="شرایط بازگشت و مرجوعی کالا" />;
}
