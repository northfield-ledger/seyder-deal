import type { Metadata } from 'next';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { countriesSorted, SECTOR_KEYS, sectorName } from '@/lib/taxonomy';
import { submitListing } from '@/lib/actions';
import { t4 } from '@/lib/dict4';
import { KINDS, kindLabel, kindName } from '@/lib/kinds';
import { currentUser } from '@/lib/auth';
import { t8 } from '@/lib/dict8';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ sent?: string; error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t(locale);
  return { title: d.sell.title, description: d.sell.intro, alternates: alternates(locale, (l) => href(l, 'sell')) };
}

export default async function Sell({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const d = t(locale);
  const s = d.sell;
  const user = await currentUser();
  return (
    <div className="wrap section narrow">
      <h1>{s.title}</h1>
      <p className="lead">{s.intro}</p>
      <p><Link href={href(locale, 'partners')}>{t4(locale).nav} →</Link>{!user && <> · <Link href={href(locale, 'account')}>{t8(locale).register} →</Link></>}</p>
      {sp.sent ? (
        <p className="ok" role="status">{s.success}</p>
      ) : (
        <form className="form" action={submitListing}>
          {sp.error && <p className="err" role="alert">{s.error}</p>}
          <input type="hidden" name="locale" value={locale} />
          <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
          <label>{kindLabel(locale)}
            <select name="kind" defaultValue="sale">
              {KINDS.map((k) => <option key={k} value={k}>{kindName(k, locale)}</option>)}
            </select>
          </label>
          <label>{s.listingTitle}<input name="title" required minLength={10} maxLength={160} /><small>{s.titleHint}</small></label>
          <label>{s.summary}<textarea name="summary" required minLength={20} maxLength={300} rows={3} /></label>
          <label>{s.description}<textarea name="description" maxLength={8000} rows={8} /></label>
          <div className="row">
            <label>{d.filters.country}
              <select name="country" required defaultValue="">
                <option value="" disabled>...</option>
                {countriesSorted(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
            <label>{s.region}<input name="region" maxLength={120} /></label>
          </div>
          <label>{d.filters.sector}
            <select name="sector" required defaultValue="">
              <option value="" disabled>...</option>
              {SECTOR_KEYS.map((k) => <option key={k} value={k}>{sectorName(k, locale)}</option>)}
            </select>
          </label>
          <div className="row">
            <label>{d.fields.price} (€)<input name="price_eur" type="number" min={1} max={5000000} /></label>
            <label>{d.fields.revenue} (€)<input name="revenue_eur" type="number" min={0} /></label>
          </div>
          <div className="row">
            <label>{d.fields.ebitda} (€)<input name="ebitda_eur" type="number" /></label>
            <label>{d.fields.employees}<input name="employees" type="number" min={0} /></label>
          </div>
          <div className="row">
            <label>{d.fields.founded}<input name="founded" type="number" min={1700} max={2100} /></label>
            <label>{d.fields.reason}<input name="reason" maxLength={200} /></label>
          </div>
          <div className="row">
            <label>{s.yourName}<input name="contact_name" required maxLength={120} autoComplete="name" defaultValue={user?.name} /></label>
            <label>{s.yourEmail}<input name="contact_email" type="email" required maxLength={200} autoComplete="email" defaultValue={user?.email} /></label>
          </div>
          <label className="check"><input type="checkbox" name="consent" required /> {s.consent}</label>
          <button className="btn" type="submit">{s.submit}</button>
        </form>
      )}
    </div>
  );
}
