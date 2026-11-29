import Link from 'next/link';
import { KINDS, kindLabel, kindName } from '@/lib/kinds';
import { formatEur, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { countriesSorted, countryName, SECTOR_KEYS, sectorName } from '@/lib/taxonomy';
import { sourceById } from '@/lib/sources';
import type { Listing } from '@/lib/store';

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function Breadcrumbs({ items }: { items: { name: string; path?: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((it, i) => (
        <span key={i}>
          {i > 0 && <span aria-hidden> / </span>}
          {it.path ? <Link href={it.path}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}
        </span>
      ))}
    </nav>
  );
}

export function ListingCard({ l, locale }: { l: Listing; locale: Locale }) {
  const d = t(locale);
  const source = sourceById(l.source_id);
  return (
    <article className="card">
      <div className="card-meta">
        <span>{countryName(l.country, locale)}{l.region ? `, ${l.region}` : ''}</span>
        <span className="pill">{sectorName(l.sector, locale)}</span>
        {l.kind && l.kind !== 'sale' && <span className="pill kind">{kindName(l.kind, locale)}</span>}
      </div>
      <h3>
        <Link href={href(locale, 'listings', l.slug)} lang={l.lang}>{l.title}</Link>
      </h3>
      <p lang={l.lang}>{l.summary}</p>
      <div className="card-foot">
        <strong>{formatEur(l.price_eur, locale) || d.fields.onRequest}</strong>
        <span className="muted">{l.origin === 'partner' && source ? d.partnerBadge(source.name) : d.directBadge}</span>
      </div>
    </article>
  );
}

export function ListingGrid({ items, locale }: { items: Listing[]; locale: Locale }) {
  const d = t(locale);
  if (!items.length) {
    return (
      <div className="empty">
        <p>{d.empty}</p>
        <Link className="btn" href={href(locale, 'sell')}>{d.emptyCta}</Link>
      </div>
    );
  }
  return <div className="grid">{items.map((l) => <ListingCard key={l.slug} l={l} locale={locale} />)}</div>;
}

const PRICES = [250_000, 500_000, 1_000_000, 2_000_000, 5_000_000];

export function SearchForm({ locale, values = {}, compact = false }: { locale: Locale; values?: { q?: string; country?: string; sector?: string; max?: string; kind?: string }; compact?: boolean }) {
  const d = t(locale);
  return (
    <form className={compact ? 'search compact' : 'search'} action={href(locale, 'listings')} method="get" role="search">
      <input type="search" name="q" placeholder={d.searchPlaceholder} defaultValue={values.q} aria-label={d.search} />
      <select name="country" defaultValue={values.country || ''} aria-label={d.filters.country}>
        <option value="">{d.filters.country} : {d.filters.all}</option>
        {countriesSorted(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
      <select name="sector" defaultValue={values.sector || ''} aria-label={d.filters.sector}>
        <option value="">{d.filters.sector} : {d.filters.all}</option>
        {SECTOR_KEYS.map((s) => <option key={s} value={s}>{sectorName(s, locale)}</option>)}
      </select>
      <select name="kind" defaultValue={values.kind || ''} aria-label={kindLabel(locale)}>
        <option value="">{kindLabel(locale)} : {d.filters.all}</option>
        {KINDS.map((k) => <option key={k} value={k}>{kindName(k, locale)}</option>)}
      </select>
      <select name="max" defaultValue={values.max || ''} aria-label={d.filters.maxPrice}>
        <option value="">{d.filters.maxPrice} : {d.filters.anyPrice}</option>
        {PRICES.map((p) => <option key={p} value={p}>{formatEur(p, locale)}</option>)}
      </select>
      <button className="btn" type="submit">{d.search}</button>
    </form>
  );
}
