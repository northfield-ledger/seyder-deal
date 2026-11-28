import type { MetadataRoute } from 'next';
import { abs, href, isLocale, Locale, locales } from '@/lib/i18n';
import { EU_COUNTRIES, countrySlug, SECTOR_KEYS, sectorSlug } from '@/lib/taxonomy';
import { allPublishedSlugs, facetCounts } from '@/lib/store';
import { sourcesForCountry } from '@/lib/sources';
import { allPosts, translationsOf } from '@/lib/blog';

export const dynamic = 'force-dynamic';

function multi(pathFor: (l: Locale) => string, priority: number): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((l) => [l, abs(pathFor(l))]));
  return locales.map((l) => ({ url: abs(pathFor(l)), alternates: { languages }, changeFrequency: 'daily', priority }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, counts] = await Promise.all([allPublishedSlugs(), facetCounts()]);
  const out: MetadataRoute.Sitemap = [
    ...multi((l) => href(l), 1),
    ...multi((l) => href(l, 'listings'), 0.9),
    ...multi((l) => href(l, 'sell'), 0.8),
    ...multi((l) => href(l, 'valuation'), 0.9),
    ...multi((l) => href(l, 'confidential'), 0.7),
    ...multi((l) => href(l, 'sources'), 0.6),
    ...multi((l) => href(l, 'blog'), 0.6),
  ];
  // Pages pays et secteur : uniquement celles qui ont du contenu (sinon noindex).
  for (const c of EU_COUNTRIES) {
    if (counts.countries[c] || sourcesForCountry(c).length) out.push(...multi((l) => href(l, 'countries', countrySlug(c, l)), 0.7));
  }
  for (const s of SECTOR_KEYS) {
    if (counts.sectors[s]) out.push(...multi((l) => href(l, 'sectors', sectorSlug(s, l)), 0.7));
  }
  for (const s of slugs) {
    const l: Locale = isLocale(s.lang) ? s.lang : 'en';
    out.push({ url: abs(href(l, 'listings', s.slug)), lastModified: new Date(s.created_at), priority: 0.5 });
  }
  for (const p of allPosts()) {
    const languages = Object.fromEntries(translationsOf(p).map((t) => [t.locale, abs(href(t.locale, 'blog', t.slug))]));
    out.push({ url: abs(href(p.locale, 'blog', p.slug)), lastModified: new Date(p.date), alternates: { languages }, priority: 0.6 });
  }
  return out;
}
