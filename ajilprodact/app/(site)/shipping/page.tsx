import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('shipping', 'شرایط ارسال و تحویل سفارش');
}

export default function ShippingPage() {
  return <CmsRouteContent slug="shipping" fallbackTitle="شرایط ارسال و تحویل سفارش" />;
}
