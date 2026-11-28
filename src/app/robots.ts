import type { MetadataRoute } from 'next';
import { abs } from '@/lib/i18n';
import { NO_INDEX } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  // Sans base de données le site montre des exemples fictifs : rien ne doit être indexé.
  if (NO_INDEX) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/*/admin'] }],
    sitemap: abs('/sitemap.xml'),
  };
}
