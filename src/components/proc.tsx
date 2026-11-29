import { Locale } from '@/lib/i18n';
import { staffLabel, t5 } from '@/lib/dict5';
import { countryName, sectorName } from '@/lib/taxonomy';
import type { Fin, ProcRow } from '@/lib/bodacc';
import { nafLabel } from '@/lib/naf';
import { fmtDate } from '@/components/prices';
import { toggleFavorite } from '@/lib/actions';
import { tf } from '@/lib/dict-fav';

function eur(n: number | null, locale: Locale): string {
  if (n == null) return '';
  if (Math.abs(n) < 1_000_000) return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

function Accounts({ fin, locale }: { fin: Fin[] | null; locale: Locale }) {
  const d = t5(locale);
  if (!fin || !fin.length) return <span className="muted small">{d.noAccounts}</span>;
  return (
    <span className="small">
      {fin.map((f) => (
        <span key={f.y} className="fin-line">
          <strong>{f.y}</strong>{f.ca ? ` ${d.revenue} ${eur(f.ca, locale)}` : ''}{f.rn != null ? ` · ${d.net} ${eur(f.rn, locale)}` : ''}
        </span>
      ))}
    </span>
  );
}

export function ProcTable({ rows, locale, withDept = false, follow }: { rows: ProcRow[]; locale: Locale; withDept?: boolean; follow?: { favs: Set<string>; back: string } }) {
  const d = t5(locale);
  const f = tf(locale);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead><tr><th>{d.company}</th><th>{d.procedure}</th><th>{d.accounts}</th><th className="num">{d.staff}</th><th>{d.date}</th><th></th>{follow && <th></th>}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.siren}>
              <td><strong lang="fr">{r.name}</strong><br /><span className="muted small">{r.country === 'FR' ? `${(locale === 'fr' && nafLabel(r.naf)) || sectorName(r.sector, locale)} · ` : ''}<span>{r.city}{r.country === 'FR' ? (withDept && r.dept ? ` (${r.dept})` : '') : `${r.city ? ', ' : ''}${countryName(r.country, locale)}`}</span></span></td>
              <td>{d.kinds[r.kind]}{r.tribunal ? <><br /><span className="muted small" lang="fr">{r.tribunal}</span></> : null}</td>
              <td>{r.country === 'FR' ? <Accounts fin={r.fin} locale={locale} /> : null}</td>
              <td className="num">{r.country === 'FR' ? staffLabel(r.staff, locale) : ''}</td>
              <td className="nowrap">{fmtDate(r.pub_date, locale)}</td>
              <td className="nowrap">{r.url ? <a href={r.url} rel="noopener nofollow" target="_blank">{d.notice} ↗</a> : null}</td>
              {follow && (
                <td className="nowrap">
                  <form action={toggleFavorite}>
                    <input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value="company" /><input type="hidden" name="ref" value={r.siren} /><input type="hidden" name="back" value={follow.back} />
                    <button className={`btn small ${follow.favs.has(r.siren) ? '' : 'ghost'}`} type="submit" title={f.followTitle}>{follow.favs.has(r.siren) ? `★ ${f.following}` : `☆ ${f.follow}`}</button>
                  </form>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
