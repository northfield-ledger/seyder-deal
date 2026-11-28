import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { countryFromSlug, countryName, countrySlug } from '@/lib/taxonomy';
import { searchListings } from '@/lib/store';
import { sourcesForCountry } from '@/lib/sources';
import { Breadcrumbs, ListingGrid } from '@/components/ui';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale; country: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, country: slug } = await params;
  const code = countryFromSlug(slug, locale);
  if (!code) return {};
  const d = t(locale);
  const name = countryName(code, locale);
  const { total } = await searchListings({ country: code, limit: 1 });
  const hasContent = total > 0 || sourcesForCountry(code).length > 0;
  return {
    title: d.countryTitle(name),
    description: d.countryIntro(name),
    alternates: alternates(locale, (l) => href(l, 'countries', countrySlug(code, l))),
    robots: hasContent ? undefined : { index: false, follow: true }, // pas de page vide dans l'index
  };
}

export default async function CountryPage({ params }: P) {
  const { locale, country: slug } = await params;
  const code = countryFromSlug(slug, locale);
  if (!code) notFound();
  const d = t(locale);
  const name = countryName(code, locale);
  const { items, total } = await searchListings({ country: code, limit: 48 });
  const sources = sourcesForCountry(code);
  return (
    <div className="wrap section">
      <Breadcrumbs items={[{ name: d.home, path: href(locale) }, { name }]} />
      <h1>{d.countryTitle(name)}</h1>
      <p className="lead">{d.countryIntro(name)}</p>
      <p className="muted">{d.results(total)}</p>
      <ListingGrid items={items} locale={locale} />
      {sources.length > 0 && (
        <section className="section">
          <h2>{d.sourcesIn(name)}</h2>
          <ul className="sources">
            {sources.map((s) => (
              <li key={s.id}>
                <a href={s.url} rel="noopener" target="_blank">{s.name} ↗</a>
                <span className="muted">{d.kind[s.kind]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
