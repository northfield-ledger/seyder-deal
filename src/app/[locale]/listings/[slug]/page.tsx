import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { abs, formatEur, href, isLocale, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { countryName, countrySlug, isSector, sectorName, sectorSlug } from '@/lib/taxonomy';
import { countView, getListing } from '@/lib/store';
import { currentUser } from '@/lib/auth';
import { favSet } from '@/lib/favs';
import { tf } from '@/lib/dict-fav';
import { toggleFavorite } from '@/lib/actions';
import { sourceById } from '@/lib/sources';
import { submitInquiry } from '@/lib/actions';
import { Breadcrumbs, JsonLd } from '@/components/ui';

type P = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<{ sent?: string; error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = await getListing(slug);
  if (!l) return {};
  // Une annonce existe dans une seule langue : canonical vers la version de cette langue.
  const home: Locale = isLocale(l.lang) ? l.lang : 'en';
  return {
    title: `${l.title} (${countryName(l.country, locale)})`,
    description: l.summary.slice(0, 160),
    alternates: { canonical: abs(href(home, 'listings', l.slug)) },
  };
}

export default async function ListingPage({ params, searchParams }: P) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  const l = await getListing(slug);
  if (!l) notFound();
  void countView(l.id).catch(() => {});
  const d = t(locale);
  const f = tf(locale);
  const user = await currentUser();
  const isFav = user ? (await favSet(user.id, 'listing')).has(String(l.id)) : false;
  const source = sourceById(l.source_id);
  const country = countryName(l.country, locale);
  const facts: [string, string | null][] = [
    [d.fields.price, formatEur(l.price_eur, locale) || d.fields.onRequest],
    [d.fields.revenue, formatEur(l.revenue_eur, locale)],
    [d.fields.ebitda, formatEur(l.ebitda_eur, locale)],
    [d.fields.employees, l.employees != null ? String(l.employees) : null],
    [d.fields.founded, l.founded != null ? String(l.founded) : null],
    [d.fields.location, [l.region, country].filter(Boolean).join(', ')],
    [d.fields.reason, l.reason],
  ];
  const crumbs = [
    { name: d.home, path: href(locale) },
    { name: country, path: href(locale, 'countries', countrySlug(l.country, locale)) },
    ...(isSector(l.sector) ? [{ name: sectorName(l.sector, locale), path: href(locale, 'sectors', sectorSlug(l.sector, locale)) }] : []),
    { name: l.title },
  ];
  return (
    <div className="wrap section detail">
      <Breadcrumbs items={crumbs} />
      <div className="detail-grid">
        <article>
          <p className="muted">{l.origin === 'partner' && source ? d.partnerBadge(source.name) : d.directBadge}</p>
          <h1 lang={l.lang}>{l.title}</h1>
          <form action={toggleFavorite}>
            <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="listing" /><input type="hidden" name="ref" value={String(l.id)} /><input type="hidden" name="back" value={href(locale, 'listings', l.slug)} />
            <button className={`btn small ${isFav ? '' : 'ghost'}`} type="submit" title={f.followTitle}>{isFav ? `★ ${f.following}` : `☆ ${f.follow}`}</button>
          </form>
          {l.lang !== locale && <p className="muted small">{d.originalLang}</p>}
          <p className="lead" lang={l.lang}>{l.summary}</p>
          {l.description && (
            <div lang={l.lang}>{l.description.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
          )}
          {l.origin === 'partner' && l.source_url && source && (
            <p><a className="btn" href={l.source_url} rel="noopener" target="_blank">{d.viewOnSource(source.name)} ↗</a></p>
          )}
        </article>
        <aside>
          <dl className="facts">
            {facts.filter(([, v]) => v).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          {l.origin === 'direct' && (
            <form id="contact" className="form" action={submitInquiry}>
              <h2>{d.contact.title}</h2>
              {sp.sent && <p className="ok" role="status">{d.contact.sent}</p>}
              {sp.error && <p className="err" role="alert">{d.sell.error}</p>}
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="slug" value={l.slug} />
              <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
              <label>{d.contact.name}<input name="name" required maxLength={120} autoComplete="name" /></label>
              <label>{d.contact.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
              <label>{d.contact.message}<textarea name="message" required minLength={10} maxLength={4000} rows={5} /></label>
              <button className="btn" type="submit">{d.contact.send}</button>
              <p className="muted small">{d.contact.privacy}</p>
            </form>
          )}
        </aside>
      </div>
      <p><Link href={href(locale, 'listings')}>← {d.seeAll}</Link></p>
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.path ? { item: abs(c.path) } : {}) })),
        }}
      />
    </div>
  );
}
