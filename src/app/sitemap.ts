import type { MetadataRoute } from 'next';
import { abs, href, isLocale, Locale, locales } from '@/lib/i18n';
import { EU_COUNTRIES, countrySlug, SECTOR_KEYS, sectorSlug } from '@/lib/taxonomy';
import { allPublishedSlugs, facetCounts } from '@/lib/store';
import { sourcesForCountry } from '@/lib/sources';
import { publishedPosts, translationsOf } from '@/lib/blog';
import { TOOL_KEYS, TOOL_SLUGS } from '@/lib/tools';
import { bodaccOverview, deptSlug, procOverview } from '@/lib/bodacc';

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
    ...multi((l) => href(l, 'tools'), 0.8),
    ...multi((l) => href(l, 'confidential'), 0.7),
    ...multi((l) => href(l, 'partners'), 0.7),
    ...multi((l) => href(l, 'sources'), 0.6),
    ...multi((l) => href(l, 'privacy'), 0.3),
    { url: abs(href('fr', 'offer')), changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: abs(href('fr', 'succession')), changeFrequency: 'weekly' as const, priority: 0.8 },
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
  // Prix de cession (BODACC) : index en 5 langues, pages département en français à partir de 10 ventes.
  const prices = await bodaccOverview().catch(() => null);
  if (prices && prices.priced >= 100) {
    out.push(...multi((l) => href(l, 'prices'), 0.8));
    for (const x of prices.depts) {
      if (x.n >= 10) out.push({ url: abs(href('fr', 'prices', deptSlug(x.k, x.name))), changeFrequency: 'weekly', priority: 0.6 });
    }
  }
  // Entreprises en procédure collective : index et pages département à partir de 10 sociétés.
  const proc = await procOverview().catch(() => null);
  if (proc && proc.total >= 50) {
    out.push(...multi((l) => href(l, 'distressed'), 0.8));
    for (const x of proc.depts) {
      if (x.n >= 10) out.push(...multi((l) => href(l, 'distressed', deptSlug(x.k, x.name)), 0.6));
    }
  }
  for (const k of TOOL_KEYS) {
    const ls = locales.filter((l) => TOOL_SLUGS[k][l]);
    const languages = Object.fromEntries(ls.map((l) => [l, abs(href(l, 'tools', TOOL_SLUGS[k][l]))]));
    for (const l of ls) out.push({ url: languages[l], alternates: { languages }, changeFrequency: 'monthly', priority: 0.8 });
  }
  for (const p of publishedPosts()) {
    const languages = Object.fromEntries(translationsOf(p).map((t) => [t.locale, abs(href(t.locale, 'blog', t.slug))]));
    out.push({ url: abs(href(p.locale, 'blog', p.slug)), lastModified: new Date(p.date), alternates: { languages }, priority: 0.6 });
  }
  return out;
}
