import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://ajilac.ir').replace(/\/$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api/', '/profile/', '/checkout/', '/cart', '/auth/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
