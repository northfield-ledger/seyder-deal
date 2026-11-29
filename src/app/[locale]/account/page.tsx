import type { Metadata } from 'next';
import Link from 'next/link';
import { href, Locale } from '@/lib/i18n';
import { t8 } from '@/lib/dict8';
import { currentUser } from '@/lib/auth';
import { listingsOfUser } from '@/lib/store';
import { kindName } from '@/lib/kinds';
import { loginAccount, logoutAccount, registerAccount } from '@/lib/actions';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t8(locale);
  return { title: d.title, description: d.meta, robots: { index: false, follow: true } };
}

export default async function Account({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t8(locale);
  const user = await currentUser();

  if (!user) {
    const err = sp.error ? d.errors[sp.error] : null;
    return (
      <div className="wrap section">
        <h1>{d.title}</h1>
        <p className="lead">{d.intro}</p>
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

  const items = await listingsOfUser(user.id);
  return (
    <div className="wrap section">
      <h1>{d.hello} {user.name}</h1>
      <p className="cta-row">
        <Link className="btn" href={href(locale, 'sell')}>{d.post}</Link>
        {user.is_admin && <Link className="btn ghost" href="/fr/admin">{d.admin}</Link>}
      </p>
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
