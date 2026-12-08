import type { MetadataRoute } from 'next';
import { getCategoryTree } from '@/lib/queries/categories';
import { getProducts } from '@/lib/queries/products';
import { queryRows } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface PublishedPage {
  slug: string;
  updated_at: Date | string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://ajilac.ir').replace(/\/$/, '');
  const [pages, categoryTree] = await Promise.all([
    queryRows<PublishedPage>(
      `SELECT slug, updated_at FROM cms_pages
       WHERE status='PUBLISHED' AND is_enabled=1 AND robots_index=1`
    ),
    getCategoryTree(),
  ]);
  const categories = flattenCategories(categoryTree);
  const products = [];

  for (let offset = 0; ; offset += 100) {
    const batch = await getProducts({ limit: 100, offset });
    products.push(...batch);
    if (batch.length < 100) break;
  }

  return [
    { url: baseUrl, changeFrequency: 'daily', priority: 1 },
    ...pages
      .filter((page) => page.slug !== 'home')
      .flatMap((page) => {
        const date = new Date(page.updated_at);
        const entry = {
          url: `${baseUrl}/${page.slug}`,
          changeFrequency: 'monthly' as const,
          priority: 0.6,
        };
        return Number.isNaN(date.getTime())
          ? [entry]
          : [{ ...entry, lastModified: date }];
      }),
    ...categories.map((category) => ({
      url: `${baseUrl}/categories/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...products.map((product) => ({
      url: `${baseUrl}/products/${product.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}

function flattenCategories<T extends { children: T[] }>(nodes: T[]): T[] {
  return nodes.flatMap((node) => [node, ...flattenCategories(node.children)]);
}
