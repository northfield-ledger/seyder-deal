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
import { JsonLd, ListingGrid } from '@/components/ui';
import { HOME } from '@/lib/dict7';
import { SectorCover } from '@/components/sector';
import { TOOL_SHORT } from '@/lib/dict6';
import { TOOL_SLUGS, toolsFor } from '@/lib/tools';
import { nafLabel } from '@/lib/naf';
import { staffLabel } from '@/lib/dict5';
import { fmtDate } from '@/components/prices';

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
  const h = HOME[locale];
  const sh = TOOL_SHORT[locale];
  const [{ items }, prices, proc] = await Promise.all([searchListings({ limit: 6 }), bodaccOverview().catch(() => null), procOverview().catch(() => null)]);
  const nCountries = proc ? Object.keys(proc.byCountry).length : 0;
  return (
    <>
      <section className="hero2">
        <div className="wrap hero2-grid">
          <div>
            <p className="eyebrow">{h.eyebrow}</p>
            <h1>{h.head[0]} <em>{h.head[1]}</em></h1>
            <p className="hero2-sub">{h.sub}</p>
            <p className="cta-row">
              <Link className="btn gold" href={href(locale, 'distressed')}>{h.cta1} →</Link>
              <Link className="btn outline" href={href(locale, 'sell')}>{h.cta2} →</Link>
            </p>
            <ul className="checks">{h.checks.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          <div className="tiles">
            {proc?.total ? <Link className="tile t-light" href={href(locale, 'distressed')}><strong>{proc.total.toLocaleString(locale)}</strong><span>{h.tProc}</span></Link> : null}
            {prices?.priced ? <Link className="tile t-gold" href={href(locale, 'prices')}><strong>{prices.priced.toLocaleString(locale)}</strong><span>{h.tPrices}</span></Link> : null}
            <Link className="tile t-dark" href={href(locale, 'tools')}><strong>{toolsFor(locale).length + 1}</strong><span>{h.tTools}</span></Link>
            {nCountries > 1 ? <Link className="tile t-line" href={href(locale, 'distressed')}><strong>{nCountries}</strong><span>{h.tCountries}</span></Link> : null}
          </div>
        </div>
      </section>

      <section className="wrap">
        <form className="bigsearch" action={href(locale, 'distressed')} method="get">
          <input type="search" name="q" maxLength={60} placeholder={h.searchPh} aria-label={h.search} />
          <button className="btn" type="submit">{h.search}</button>
        </form>
        <div className="doors">
          {([['listings', 0], ['valuation', 1], ['prices', 2]] as const).map(([seg, i]) => (
            <Link key={seg} className="door" href={href(locale, seg)}><strong>{h.doors[i][0]}</strong><span>{h.doors[i][1]}</span><em>→</em></Link>
          ))}
        </div>
      </section>

      {proc?.recent.length ? (
        <section className="wrap section">
          <div className="section-head">
            <h2>{h.recent}</h2>
            <Link href={href(locale, 'distressed')}>{h.recentAll} →</Link>
          </div>
          <div className="grid">
            {proc.recent.slice(0, 6).map((r) => (
              <a key={r.siren} className="card pcard" href={r.url || href(locale, 'distressed')} rel="noopener nofollow" target="_blank">
                <SectorCover sector={r.sector} />
                <div className="body">
                  <div className="card-meta"><span className="tag">{t5(locale).kinds[r.kind]}</span><span>{fmtDate(r.pub_date, locale)}</span></div>
                  <h3 lang="fr">{r.name}</h3>
                  <p>{(locale === 'fr' && nafLabel(r.naf)) || sectorName(r.sector, locale)}</p>
                  <div className="card-foot"><span>{r.city}{r.dept ? ` (${r.dept})` : ''}</span><span>{staffLabel(r.staff, locale)}</span></div>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {items.length ? (
        <section className="wrap section">
          <div className="section-head">
            <h2>{d.latest}</h2>
            <Link href={href(locale, 'listings')}>{d.seeAll}</Link>
          </div>
          <ListingGrid items={items} locale={locale} />
        </section>
      ) : null}

      <section className="wrap section">
        <div className="section-head">
          <h2>{h.tools}</h2>
          <Link href={href(locale, 'tools')}>{h.toolsAll} →</Link>
        </div>
        <div className="tool-grid">
          <Link className="tool-card" href={href(locale, 'valuation')}><strong>{sh.valuation[0]}</strong><span>{sh.valuation[1]}</span></Link>
          {toolsFor(locale).map((k) => <Link key={k} className="tool-card" href={href(locale, 'tools', TOOL_SLUGS[k][locale])}><strong>{sh[k][0]}</strong><span>{sh[k][1]}</span></Link>)}
        </div>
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
