import type { Metadata } from 'next';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return getCmsMetadata('home', 'خرید آنلاین آجیل و خشکبار');
}

export default function HomePage() {
  return <CmsRouteContent slug="home" fallbackTitle="خرید آنلاین آجیل و خشکبار" />;
}
