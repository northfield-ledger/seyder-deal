import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, CoreLocale, href, Locale } from '@/lib/i18n';
import { packOf } from '@/lib/packs';
import { t5 } from '@/lib/dict5';
import { deptSlug, PROC_PAGE, procOverview, procSearch } from '@/lib/bodacc';
import { countryName, isSector, SECTOR_KEYS, sectorName } from '@/lib/taxonomy';
import { subscribeAlert } from '@/lib/actions';
import { fmtDate } from '@/components/prices';
import { ProcTable } from '@/components/proc';
import { currentUser } from '@/lib/auth';
import { favSet } from '@/lib/favs';

export const dynamic = 'force-dynamic';

const Q_CORE: Record<CoreLocale, [string, string]> = {
  fr: ['Activité, mot-clé ou nom de société', 'mode, restaurant, transport, boulangerie...'],
  en: ['Activity, keyword or company name', 'mode, restaurant, transport...'],
  de: ['Tätigkeit, Stichwort oder Firmenname', 'mode, restaurant, transport...'],
  es: ['Actividad, palabra clave o nombre', 'mode, restaurant, transport...'],
  it: ['Attività, parola chiave o nome', 'mode, restaurant, transport...'],
};
const qOf = (l: Locale): [string, string] => (l in Q_CORE ? Q_CORE[l as CoreLocale] : (packOf(l).misc?.distressedSearch as [string, string] | undefined) || Q_CORE.en);
type SP = { q?: string; c?: string; s?: string; d?: string; k?: string; e?: string; a?: string; p?: string; alert?: string };
type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> };

function clean(sp: SP) {
  const country = sp.c && /^[A-Za-z]{2}$/.test(sp.c) ? sp.c.toUpperCase() : '';
  const sector = sp.s && isSector(sp.s) ? sp.s : '';
  const dept = sp.d && /^[0-9A-Za-z]{2,3}$/.test(sp.d) ? sp.d.toUpperCase() : '';
  const kind = sp.k === 'rj' || sp.k === 'sv' || sp.k === 'lj' || sp.k === 'bk' || sp.k === 'rs' ? sp.k : '';
  const staff = sp.e === '10' || sp.e === '50' ? sp.e : '';
  const withAccounts = sp.a === '1';
  const q = (sp.q || '').trim().slice(0, 60);
  const page = Math.min(200, Math.max(1, parseInt(sp.p || '1', 10) || 1));
  return { q, country, sector, dept, kind, staff, withAccounts, page, filtered: !!(q || country || sector || dept || kind || staff || withAccounts) };
}

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { locale } = await params;
  const f = clean(await searchParams);
  const d = t5(locale);
  const o = await procOverview();
  return {
    title: d.title,
    description: d.description,
    alternates: alternates(locale, (l) => href(l, 'distressed')),
    // Les vues filtrées ou paginées ne sont pas indexées : seule la page principale l'est.
    robots: o.total >= 50 && !f.filtered && f.page === 1 ? undefined : { index: false, follow: true },
  };
}

export default async function Distressed({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const f = clean(sp);
  const d = t5(locale);
  const [o, res] = await Promise.all([procOverview(), procSearch(f)]);
  const base = href(locale, 'distressed');
  const qs = (page: number) => {
    const q = new URLSearchParams();
    if (f.q) q.set('q', f.q);
    if (f.country) q.set('c', f.country);
    if (f.sector) q.set('s', f.sector);
    if (f.dept) q.set('d', f.dept);
    if (f.kind) q.set('k', f.kind);
    if (f.staff) q.set('e', f.staff);
    if (f.withAccounts) q.set('a', '1');
    if (page > 1) q.set('p', String(page));
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  const pages = Math.ceil(res.total / PROC_PAGE);
  const user = await currentUser();
  const favs = user ? await favSet(user.id, 'company') : new Set<string>();
  return (
    <div className="wrap section">
      <h1>{d.title}</h1>
      <p className="lead">{d.intro}</p>
      {locale === 'fr' && <p><Link className="link-strong" href={href(locale, 'offer')}>Préparer une offre de reprise conforme à l’article L. 642-2 →</Link></p>}
      <p className="muted small">{d.warn}</p>
      {!o.total ? (
        <p className="empty">{d.empty}</p>
      ) : (
        <>
          <section id="alert" className="alert-band"><h2>{d.alert.title}</h2>
          {sp.alert === 'pending' || sp.alert === 'ok' || sp.alert === 'off' ? (
            <p className="ok" role="status">{d.alert[sp.alert]}</p>
          ) : (
            <form className="band-form" action={subscribeAlert}>
              {sp.alert === 'error' && <p className="err" role="alert">{d.alert.error}</p>}
              <p className="muted small">{d.alert.intro}</p>
              <input type="hidden" name="locale" value={locale} />
              <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
                <label>{d.filters.sector}
                  <select name="sector" defaultValue={f.sector}>
                    <option value="">{d.alert.anySector}</option>
                    {SECTOR_KEYS.map((s) => <option key={s} value={s}>{sectorName(s, locale)}</option>)}
                  </select>
                </label>
                <label>{d.filters.dept}
                  <select name="dept" defaultValue={f.dept}>
                    <option value="">{d.alert.anyDept}</option>
                    {o.depts.map((x) => <option key={x.k} value={x.k}>{x.k} {x.name}</option>)}
                  </select>
                </label>
              <label>{d.alert.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
              <label className="check"><input type="checkbox" name="consent" required /> {d.alert.consent}</label>
              <button className="btn" type="submit">{d.alert.submit}</button>
            </form>
          )}
          </section>
          <p className="kpis">
            <span><strong>{o.total.toLocaleString(locale)}</strong> {d.kpi}</span>
            {Object.keys(o.byCountry).length > 1 ? Object.entries(o.byCountry).sort((a, b) => b[1] - a[1]).map(([c, n]) => <span key={c}>{countryName(c, locale)} : <strong>{n.toLocaleString(locale)}</strong></span>) : (['rj', 'sv', 'lj'] as const).map((k) => o.byKind[k] ? <span key={k}>{d.kinds[k]} : <strong>{o.byKind[k].toLocaleString(locale)}</strong></span> : null)}
            <span>{d.updated} : <strong>{fmtDate(o.last, locale)}</strong></span>
          </p>
          <form className="filters" action={base} method="get">
            <div className="searchbar wide">
              <input type="search" name="q" defaultValue={f.q} maxLength={60} placeholder={`${qOf(locale)[0]} : ${qOf(locale)[1]}`} aria-label={qOf(locale)[0]} />
              <button className="btn" type="submit">{d.filters.submit}</button>
            </div>
            {Object.keys(o.byCountry).length > 1 && (
              <label>{d.countryLabel}
                <select name="c" defaultValue={f.country}>
                  <option value="">{d.filters.all}</option>
                  {Object.keys(o.byCountry).sort().map((c) => <option key={c} value={c}>{countryName(c, locale)}</option>)}
                </select>
              </label>
            )}
            <label>{d.filters.sector}
              <select name="s" defaultValue={f.sector}>
                <option value="">{d.filters.all}</option>
                {SECTOR_KEYS.map((s) => <option key={s} value={s}>{sectorName(s, locale)}</option>)}
              </select>
            </label>
            <label>{d.filters.dept}
              <select name="d" defaultValue={f.dept}>
                <option value="">{d.filters.all}</option>
                {o.depts.map((x) => <option key={x.k} value={x.k}>{x.k} {x.name}</option>)}
              </select>
            </label>
            <label>{d.filters.kind}
              <select name="k" defaultValue={f.kind}>
                <option value="">{d.filters.all}</option>
                {(['rj', 'sv', 'lj', 'bk', 'rs'] as const).filter((k) => o.byKind[k]).map((k) => <option key={k} value={k}>{d.kinds[k]}</option>)}
              </select>
            </label>
            <label>{d.filters.staff}
              <select name="e" defaultValue={f.staff}>
                <option value="">{d.filters.all}</option>
                <option value="10">{d.filters.staff10}</option>
                <option value="50">{d.filters.staff50}</option>
              </select>
            </label>
            <label className="check"><input type="checkbox" name="a" value="1" defaultChecked={f.withAccounts} /> {d.filters.accounts}</label>
            {f.filtered && <Link href={base}>{d.filters.reset}</Link>}
          </form>
          <h2>{f.filtered ? d.results(res.total) : d.operating}</h2>
          <ProcTable rows={res.rows} locale={locale} withDept follow={{ favs, back: qs(f.page) }} />
          {pages > 1 && (
            <p className="cta-row">
              {f.page > 1 && <Link className="btn small ghost" href={qs(f.page - 1)} rel="prev">← {d.prev}</Link>}
              <span className="muted">{f.page} / {pages}</span>
              {f.page < pages && <Link className="btn small ghost" href={qs(f.page + 1)} rel="next">{d.next} →</Link>}
            </p>
          )}

          <p style={{ marginTop: 28 }}><Link className="btn ghost" href={href(locale, 'confidential')}>{d.cta}</Link></p>
          <h2>{d.byDept}</h2>
          <ul className="depts">
            {o.depts.map((x) => (
              <li key={x.k}><Link href={href(locale, 'distressed', deptSlug(x.k, x.name))}>{x.k} {x.name}</Link><span className="muted"> · {x.n.toLocaleString(locale)}</span></li>
            ))}
          </ul>
        </>
      )}
      <h2>{d.eu.title}</h2>
      <p>{d.eu.text}</p>
      <ul className="sources">
        <li><a href="https://webgate.ec.europa.eu/iri/index.html" rel="noopener" target="_blank">{d.eu.search} ↗</a></li>
        <li><a href="https://e-justice.europa.eu/topics/registers-business-insolvency-land/bankruptcy-and-insolvency-registers_en" rel="noopener" target="_blank">{d.eu.registers} ↗</a></li>
      </ul>
      <p className="muted small">{d.source}</p>
    </div>
  );
}
