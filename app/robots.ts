import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/privacy', '/cookies', '/contact'],
      disallow: [
        '/dashboard', '/customers', '/products', '/sales', '/expenses',
        '/reports', '/settings', '/suppliers', '/setup', '/more',
        '/auth/', '/reset-password',
      ],
    },
  };
}
