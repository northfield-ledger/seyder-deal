import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { countriesSorted, countrySlug } from '@/lib/taxonomy';
import { sourcesForCountry } from '@/lib/sources';

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t(locale);
  return { title: d.sourcesTitle, description: d.sourcesIntro, alternates: alternates(locale, (l) => href(l, 'sources')) };
}

export default async function Sources({ params }: P) {
  const { locale } = await params;
  const d = t(locale);
  const groups = countriesSorted(locale).map((c) => ({ ...c, sources: sourcesForCountry(c.code) })).filter((g) => g.sources.length);
  return (
    <div className="wrap section narrow">
      <h1>{d.sourcesTitle}</h1>
      <p className="lead">{d.sourcesIntro}</p>
      {groups.map((g) => (
        <section key={g.code}>
          <h2><Link href={href(locale, 'countries', countrySlug(g.code, locale))}>{g.name}</Link></h2>
          <ul className="sources">
            {g.sources.map((s) => (
              <li key={s.id}>
                <a href={s.url} rel="noopener" target="_blank">{s.name} ↗</a>
                <span className="muted">{d.kind[s.kind]}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
