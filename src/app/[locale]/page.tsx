import type { Metadata } from 'next';
import Link from 'next/link';
import { abs, alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { t2 } from '@/lib/dict2';
import { countriesSorted, countrySlug, SECTOR_KEYS, sectorName, sectorSlug } from '@/lib/taxonomy';
import { searchListings } from '@/lib/store';
import { bodaccOverview, procOverview } from '@/lib/bodacc';
import { t3 } from '@/lib/dict3';
import { t5 } from '@/lib/dict5';
import { JsonLd, ListingGrid, SearchForm } from '@/components/ui';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t(locale);
  return { title: { absolute: `Seyder Deal : ${d.tagline}` }, description: d.metaDescription, alternates: alternates(locale, (l) => href(l)) };
}

export default async function Home({ params }: P) {
  const { locale } = await params;
  const d = t(locale);
  const d2 = t2(locale);
  const [{ items }, prices, proc] = await Promise.all([searchListings({ limit: 6 }), bodaccOverview().catch(() => null), procOverview().catch(() => null)]);
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>{d.heroTitle}</h1>
          <p className="lead">{d.heroSub}</p>
          <SearchForm locale={locale} />
          <p><Link className="link-strong" href={href(locale, 'sell')}>{d.sellCta} →</Link></p>
          {(prices?.priced || proc?.total) ? (
            <p className="kpis">
              {prices?.priced ? <Link href={href(locale, 'prices')}><strong>{prices.priced.toLocaleString(locale)}</strong> {t3(locale).kpiSales} →</Link> : null}
              {proc?.total ? <Link href={href(locale, 'distressed')}><strong>{proc.total.toLocaleString(locale)}</strong> {t5(locale).kpi} →</Link> : null}
            </p>
          ) : null}
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>{d.latest}</h2>
          <Link href={href(locale, 'listings')}>{d.seeAll}</Link>
        </div>
        <ListingGrid items={items} locale={locale} />
      </section>

      <section className="wrap section two">
        <Link className="promo" href={href(locale, 'valuation')}>
          <h2>{d2.v.title}</h2>
          <p>{d2.v.intro}</p>
          <span className="link-strong">{d2.v.submit} →</span>
        </Link>
        <Link className="promo" href={href(locale, 'confidential')}>
          <h2>{d2.c.title}</h2>
          <p>{d2.c.intro}</p>
          <span className="link-strong">{d2.c.submit} →</span>
        </Link>
      </section>

      <section className="wrap section">
        <h2>{d.howTitle}</h2>
        <ol className="steps">
          {d.how.map(([title, text]) => (
            <li key={title}><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ol>
      </section>

      <section className="wrap section two">
        <div>
          <h2>{d.byCountry}</h2>
          <ul className="links">
            {countriesSorted(locale).map((c) => (
              <li key={c.code}><Link href={href(locale, 'countries', countrySlug(c.code, locale))}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{d.bySector}</h2>
          <ul className="links">
            {SECTOR_KEYS.map((s) => (
              <li key={s}><Link href={href(locale, 'sectors', sectorSlug(s, locale))}>{sectorName(s, locale)}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap section narrow">
        <h2>{d.faqTitle}</h2>
        {d.faq.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>

      <JsonLd
        data={[
          { '@context': 'https://schema.org', '@type': 'Organization', name: 'Seyder Deal', url: abs(href(locale)) },
          {
            '@context': 'https://schema.org', '@type': 'WebSite', name: 'Seyder Deal', url: abs(href(locale)), inLanguage: locale,
            potentialAction: { '@type': 'SearchAction', target: `${abs(href(locale, 'listings'))}?q={query}`, 'query-input': 'required name=query' },
          },
          {
            '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: d.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
          },
        ]}
      />
    </>
  );
}
