import type { Metadata } from 'next';
import Link from 'next/link';
import { href, Locale } from '@/lib/i18n';
import { t8 } from '@/lib/dict8';
import { currentUser } from '@/lib/auth';
import { listingsOfUser } from '@/lib/store';
import { kindName } from '@/lib/kinds';
import { loginAccount, logoutAccount, registerAccount, saveDossier, toggleFavorite } from '@/lib/actions';
import { companyFavs, listingFavs, STAGES } from '@/lib/favs';
import { tf } from '@/lib/dict-fav';
import { t5 } from '@/lib/dict5';
import { countryName } from '@/lib/taxonomy';
import type { Fin } from '@/lib/bodacc';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t8(locale);
  return { title: d.title, description: d.meta, robots: { index: false, follow: true } };
}

function eur(n: number | null, locale: Locale): string {
  return n == null ? '' : new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', notation: Math.abs(n) >= 1_000_000 ? 'compact' : 'standard', maximumFractionDigits: Math.abs(n) >= 1_000_000 ? 1 : 0 }).format(n);
}
function pct(x: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format(x);
}
/** Dernier exercice publié, variation du chiffre d'affaires sur un an et marge nette. */
function quickRead(fin: Fin[] | null): { last: Fin; growth: number | null; margin: number | null } | null {
  const rows = (fin || []).filter((x) => x.ca).sort((a, b) => b.y - a.y);
  if (!rows.length) return null;
  const [last, prev] = rows;
  return { last, growth: prev?.ca ? (last.ca! - prev.ca) / prev.ca : null, margin: last.rn != null && last.ca ? last.rn / last.ca : null };
}

export default async function Account({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t8(locale);
  const f = tf(locale);
  const user = await currentUser();

  if (!user) {
    const err = sp.error ? d.errors[sp.error] : null;
    return (
      <div className="wrap section">
        <h1>{d.title}</h1>
        <p className="lead">{d.intro}</p>
        <h2>{f.benefitsTitle}</h2>
        <ul className="ticks">{f.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="two">
          <form id="login" className="form" action={loginAccount}>
            <h2>{d.login}</h2>
            <input type="hidden" name="locale" value={locale} />
            <label>{d.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label>{d.password}<input name="password" type="password" required maxLength={200} autoComplete="current-password" /></label>
            <button className="btn" type="submit">{d.login}</button>
          </form>
          <form id="register" className="form" action={registerAccount}>
            <h2>{d.register}</h2>
            <input type="hidden" name="locale" value={locale} />
            <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
            <label>{d.name}<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label>
            <label>{d.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label>{d.password}<input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" /><small>{d.passwordHint}</small></label>
            <details><summary className="small muted">{d.code}</summary><input name="code" type="password" maxLength={200} autoComplete="off" /></details>
            <label className="check"><input type="checkbox" name="consent" required /> {d.consent}</label>
            <button className="btn" type="submit">{d.register}</button>
          </form>
        </div>
      </div>
    );
  }

  const [items, companies, savedListings] = await Promise.all([listingsOfUser(user.id), companyFavs(user.id), listingFavs(user.id)]);
  const d5 = t5(locale);
  const back = href(locale, 'account');
  return (
    <div className="wrap section">
      <h1>{d.hello} {user.name}</h1>
      <p className="cta-row">
        <Link className="btn" href={href(locale, 'sell')}>{d.post}</Link>
        {user.is_admin && <Link className="btn ghost" href="/fr/admin">{d.admin}</Link>}
      </p>
      <h2 id="dossiers">{f.dossiers}</h2>
      <p className="muted small">{f.dossiersIntro}</p>
      {companies.length + savedListings.length === 0 ? (
        <p className="empty">{f.noDossier} <Link href={href(locale, 'distressed')}>{f.browse} →</Link></p>
      ) : (
        <div className="dossiers">
          {companies.map((c) => {
            const r = quickRead(c.fin);
            const offerQs = new URLSearchParams({ debtor: c.name, debtorSiren: c.siren, ...(c.tribunal ? { court: c.tribunal } : {}) }).toString();
            return (
              <article key={c.siren} id={`d-${c.siren}`} className="dossier">
                <h3 lang="fr">{c.name}</h3>
                <p className="muted small">{d5.kinds[c.kind]}{c.tribunal ? ` · ${c.tribunal}` : ''} · {[c.city, c.country === 'FR' ? c.dept : countryName(c.country, locale)].filter(Boolean).join(', ')}{c.pub_date ? ` · ${new Date(c.pub_date).toLocaleDateString(locale)}` : ''}</p>
                <p className="small"><strong>{f.analysis} :</strong> {r ? <>{r.last.y} · {d5.revenue} {eur(r.last.ca, locale)}{r.growth != null ? ` · ${f.growth} ${pct(r.growth, locale)}` : ''}{r.margin != null ? ` · ${f.margin} ${pct(r.margin, locale)}` : ''}</> : f.noFin}</p>
                <form className="form compact" action={saveDossier}>
                  <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="company" /><input type="hidden" name="ref" value={c.siren} />
                  <label>{f.stage}<select name="stage" defaultValue={c.stage}>{STAGES.map((s) => <option key={s} value={s}>{f.stages[s]}</option>)}</select></label>
                  <label>{f.note}<textarea name="note" rows={3} maxLength={4000} defaultValue={c.note || ''} /></label>
                  <button className="btn small" type="submit">{f.save}</button>
                </form>
                <p className="cta-row">
                  {c.country === 'FR' && c.kind !== 'bk' && <Link className="btn small ghost" href={`${href('fr', 'offer')}?${offerQs}`}>{f.offer}</Link>}
                  {c.url && <a className="btn small ghost" href={c.url} rel="noopener nofollow" target="_blank">{f.notice} ↗</a>}
                </p>
                <form action={toggleFavorite}>
                  <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="company" /><input type="hidden" name="ref" value={c.siren} /><input type="hidden" name="back" value={back} />
                  <button className="linklike small" type="submit">{f.remove}</button>
                </form>
              </article>
            );
          })}
          {savedListings.map((l) => (
            <article key={l.id} id={`d-${l.id}`} className="dossier">
              <h3>{l.status === 'published' ? <Link href={href(locale, 'listings', l.slug)}>{l.title}</Link> : l.title}</h3>
              <p className="muted small">{f.savedListings} · {countryName(l.country, locale)}{l.price_eur ? ` · ${eur(l.price_eur, locale)}` : ''}</p>
              <form className="form compact" action={saveDossier}>
                <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="listing" /><input type="hidden" name="ref" value={String(l.id)} />
                <label>{f.stage}<select name="stage" defaultValue={l.stage}>{STAGES.map((s) => <option key={s} value={s}>{f.stages[s]}</option>)}</select></label>
                <label>{f.note}<textarea name="note" rows={3} maxLength={4000} defaultValue={l.note || ''} /></label>
                <button className="btn small" type="submit">{f.save}</button>
              </form>
              <form action={toggleFavorite}>
                <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="listing" /><input type="hidden" name="ref" value={String(l.id)} /><input type="hidden" name="back" value={back} />
                <button className="linklike small" type="submit">{f.remove}</button>
              </form>
            </article>
          ))}
        </div>
      )}
      <h2>{d.myListings}</h2>
      {items.length === 0 ? <p className="muted">{d.none}</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{d.colTitle}</th><th>{d.colStatus}</th><th>{d.colViews}</th><th>{d.colContacts}</th><th>{d.colDate}</th></tr></thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id}>
                  <td>{l.status === 'published' ? <Link href={href(locale, 'listings', l.slug)}>{l.title}</Link> : l.title}<br /><span className="small muted">{kindName(l.kind, locale)}</span></td>
                  <td>{d.status[l.status] || l.status}</td>
                  <td>{l.views}</td>
                  <td>{l.inquiries}</td>
                  <td>{new Date(l.created_at).toLocaleDateString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form action={logoutAccount} style={{ marginTop: 24 }}>
        <input type="hidden" name="locale" value={locale} />
        <button className="btn small ghost" type="submit">{d.logout}</button>
      </form>
    </div>
  );
}
