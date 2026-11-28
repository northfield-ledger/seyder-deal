import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { sectorFromSlug, sectorName, sectorSlug } from '@/lib/taxonomy';
import { searchListings } from '@/lib/store';
import { Breadcrumbs, ListingGrid } from '@/components/ui';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale; sector: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sector: slug } = await params;
  const key = sectorFromSlug(slug, locale);
  if (!key) return {};
  const d = t(locale);
  const name = sectorName(key, locale);
  const { total } = await searchListings({ sector: key, limit: 1 });
  return {
    title: d.sectorTitle(name),
    description: d.sectorIntro(name),
    alternates: alternates(locale, (l) => href(l, 'sectors', sectorSlug(key, l))),
    robots: total > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function SectorPage({ params }: P) {
  const { locale, sector: slug } = await params;
  const key = sectorFromSlug(slug, locale);
  if (!key) notFound();
  const d = t(locale);
  const name = sectorName(key, locale);
  const { items, total } = await searchListings({ sector: key, limit: 48 });
  return (
    <div className="wrap section">
      <Breadcrumbs items={[{ name: d.home, path: href(locale) }, { name }]} />
      <h1>{d.sectorTitle(name)}</h1>
      <p className="lead">{d.sectorIntro(name)}</p>
      <p className="muted">{d.results(total)}</p>
      <ListingGrid items={items} locale={locale} />
    </div>
  );
}
