import type { Metadata } from 'next';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { t4 } from '@/lib/dict4';
import { countriesSorted } from '@/lib/taxonomy';
import { CSV_COLUMNS } from '@/lib/csv';
import { submitBulk } from '@/lib/actions';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ sent?: string; rej?: string; error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t4(locale);
  return { title: d.title, description: d.description, alternates: alternates(locale, (l) => href(l, 'partners')) };
}

export default async function Partners({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t4(locale);
  const sent = sp.sent != null ? Math.max(0, parseInt(sp.sent, 10) || 0) : null;
  const rej = Math.max(0, parseInt(sp.rej || '0', 10) || 0);
  return (
    <div className="wrap section narrow">
      <h1>{d.title}</h1>
      <p className="lead">{d.lead}</p>
      {d.points.map(([h, p]) => (
        <section key={h}><h2>{h}</h2><p>{p}</p></section>
      ))}
      <h2>{d.howTitle}</h2>
      <p>{d.how}</p>
      <p><a className="btn ghost" href="/api/partners-template">{d.template}</a></p>
      <p className="muted small">{d.columns} : {CSV_COLUMNS.join(', ')}</p>
      <p>{d.feed} <a href="mailto:contact@seyder-partners.com">contact@seyder-partners.com</a></p>
      <h2 id="upload">{d.formTitle}</h2>
      {sent ? (
        <p className="ok" role="status">{d.success(sent, rej)}</p>
      ) : (
        <form className="form" action={submitBulk}>
          {sp.error && <p className="err" role="alert">{sp.error === '2' ? d.errorEmpty : d.error}</p>}
          <input type="hidden" name="locale" value={locale} />
          <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
          <div className="row">
            <label>{d.org}<input name="org" required minLength={2} maxLength={160} autoComplete="organization" /></label>
            <label>{d.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
          </div>
          <div className="row">
            <label>{d.site}<input name="site" maxLength={200} placeholder="https://" /></label>
            <label>{d.country}
              <select name="country" required defaultValue="">
                <option value="" disabled>...</option>
                {countriesSorted(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
          </div>
          <label>{d.file}<input name="file" type="file" accept=".csv,text/csv,text/plain" required /></label>
          <label className="check"><input type="checkbox" name="consent" required /> {d.consent}</label>
          <button className="btn" type="submit">{d.submit}</button>
        </form>
      )}
      <p className="muted small">{t(locale).footer}</p>
    </div>
  );
}
