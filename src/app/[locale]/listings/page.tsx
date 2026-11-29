import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { isCountry, isSector } from '@/lib/taxonomy';
import { MAX_PRICE_EUR, searchListings } from '@/lib/store';
import { isKind } from '@/lib/kinds';
import { ListingGrid, SearchForm } from '@/components/ui';

export const dynamic = 'force-dynamic';

type SP = { q?: string; country?: string; sector?: string; max?: string; kind?: string; page?: string };
type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> };
const PER_PAGE = 24;

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t(locale);
  const filtered = !!(sp.q || sp.country || sp.sector || sp.max || sp.kind || sp.page);
  return {
    title: d.nav.browse,
    description: d.metaDescription,
    alternates: alternates(locale, (l) => href(l, 'listings')),
    // Les combinaisons de filtres ne sont pas indexées : les pages pays et secteur portent le SEO.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function Listings({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t(locale);
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const max = Math.min(parseInt(sp.max || '0', 10) || 0, MAX_PRICE_EUR);
  const { items, total } = await searchListings({
    q: sp.q?.slice(0, 80),
    country: sp.country && isCountry(sp.country) ? sp.country : undefined,
    sector: sp.sector && isSector(sp.sector) ? sp.sector : undefined,
    kind: sp.kind && isKind(sp.kind) ? sp.kind : undefined,
    maxPrice: max || undefined,
    limit: PER_PAGE,
    offset: (page - 1) * PER_PAGE,
  });
  const pages = Math.ceil(total / PER_PAGE);
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const k of ['q', 'country', 'sector', 'max'] as const) if (sp[k]) u.set(k, sp[k]!);
    if (p > 1) u.set('page', String(p));
    const s = u.toString();
    return href(locale, 'listings') + (s ? `?${s}` : '');
  };
  return (
    <div className="wrap section">
      <h1>{d.nav.browse}</h1>
      <SearchForm locale={locale} values={sp} compact />
      <p className="muted">{d.results(total)}</p>
      <ListingGrid items={items} locale={locale} />
      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          {page > 1 && <Link href={qs(page - 1)} rel="prev">←</Link>}
          <span>{page} / {pages}</span>
          {page < pages && <Link href={qs(page + 1)} rel="next">→</Link>}
        </nav>
      )}
    </div>
  );
}
