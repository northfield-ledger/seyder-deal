import type { Metadata } from 'next';
import Link from 'next/link';
import { abs, alternates, formatEur, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { t2 } from '@/lib/dict2';
import { countriesSorted, SECTOR_KEYS, sectorName } from '@/lib/taxonomy';
import { submitValuation } from '@/lib/actions';
import { JsonLd } from '@/components/ui';

export const dynamic = 'force-dynamic';

type SP = { ml?: string; mh?: string; el?: string; eh?: string; ql?: string; qh?: string; d?: string; error?: string };
type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> };

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t2(locale).v;
  return {
    title: d.title,
    description: d.meta,
    alternates: alternates(locale, (l) => href(l, 'valuation')),
    robots: sp.el || sp.error ? { index: false, follow: true } : undefined,
  };
}

const num = (v?: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 1e11 ? n : null;
};

export default async function Valuation({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t(locale);
  const v = t2(locale).v;
  const r = { ml: num(sp.ml), mh: num(sp.mh), el: num(sp.el), eh: num(sp.eh), ql: num(sp.ql), qh: num(sp.qh), d: num(sp.d) };
  const hasResult = r.ml != null && r.mh != null && r.el != null && r.eh != null && r.ql != null && r.qh != null;
  const x = (n: number) => `${n.toLocaleString(locale, { maximumFractionDigits: 1 })}x`;

  return (
    <div className="wrap section narrow">
      <h1>{v.title}</h1>
      <p className="lead">{v.intro}</p>

      {hasResult ? (
        <section id="result" className="result">
          <h2>{v.resultTitle}</h2>
          <p className="big">{formatEur(r.ql, locale)} <span>-</span> {formatEur(r.qh, locale)}</p>
          <p className="muted">{v.equity}</p>
          <dl className="facts">
            <div><dt>{v.ev}</dt><dd>{formatEur(r.el, locale)} - {formatEur(r.eh, locale)}</dd></div>
            <div><dt>{v.multiple}</dt><dd>{x(r.ml!)} - {x(r.mh!)}</dd></div>
            <div><dt>{v.debtLine}</dt><dd>{formatEur(r.d ?? 0, locale)}</dd></div>
          </dl>
          <p className="small muted">{v.method}</p>
          <p className="small muted">{v.disclaimer}</p>
          <p className="cta-row">
            <Link className="btn" href={href(locale, 'sell')}>{v.next}</Link>
            <Link className="link-strong" href={href(locale, 'valuation')}>{v.again}</Link>
          </p>
        </section>
      ) : (
        <form className="form" action={submitValuation}>
          {sp.error && <p className="err" role="alert">{v.error}</p>}
          <input type="hidden" name="locale" value={locale} />
          <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className="row">
            <label>{d.filters.sector}
              <select name="sector" required defaultValue="">
                <option value="" disabled>...</option>
                {SECTOR_KEYS.map((k) => <option key={k} value={k}>{sectorName(k, locale)}</option>)}
              </select>
            </label>
            <label>{d.filters.country}
              <select name="country" defaultValue="">
                <option value="">...</option>
                {countriesSorted(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
          </div>
          <div className="row">
            <label>{v.revenue}<input name="revenue" type="number" min={0} inputMode="numeric" /></label>
            <label>{v.ebitda}<input name="ebitda" type="number" min={1000} required inputMode="numeric" /><small>{v.ebitdaHint}</small></label>
          </div>
          <label>{v.debt}<input name="net_debt" type="number" min={0} defaultValue={0} inputMode="numeric" /><small>{v.debtHint}</small></label>
          <label className="check"><input type="checkbox" name="owner" /> {v.q1}</label>
          <label className="check"><input type="checkbox" name="concentrated" /> {v.q2}</label>
          <label className="check"><input type="checkbox" name="recurring" /> {v.q3}</label>
          <label className="check"><input type="checkbox" name="growing" /> {v.q4}</label>
          <div className="row">
            <label>{v.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label>{v.name}<input name="name" maxLength={120} autoComplete="name" /></label>
          </div>
          <label className="check"><input type="checkbox" name="contact_me" /> {v.contactMe}</label>
          <label className="check"><input type="checkbox" name="consent" required /> {v.consent}</label>
          <button className="btn" type="submit">{v.submit}</button>
          <p className="small muted">{v.disclaimer}</p>
        </form>
      )}

      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'WebApplication', name: v.title, description: v.meta,
          url: abs(href(locale, 'valuation')), applicationCategory: 'FinanceApplication', operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, inLanguage: locale,
        }}
      />
    </div>
  );
}
