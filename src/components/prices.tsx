import { formatEur, Locale } from '@/lib/i18n';
import { t3 } from '@/lib/dict3';
import { sectorName } from '@/lib/taxonomy';
import type { Row, Stat } from '@/lib/bodacc';

export const BODACC_URL = 'https://www.data.gouv.fr/dataservices/672cf66ea47b8d4c15d13d5b';

export function fmtDate(v: string | Date | null, locale: Locale): string {
  if (!v) return '';
  const d = new Date(typeof v === 'string' ? `${v.slice(0, 10)}T00:00:00Z` : v);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function SectorTable({ rows, locale }: { rows: Stat[]; locale: Locale }) {
  const d = t3(locale);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead><tr><th>{d.sector}</th><th className="num">{d.sales}</th><th className="num">{d.median}</th><th className="num">{d.range}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.k}>
              <td>{sectorName(r.k, locale)}</td>
              <td className="num">{r.n.toLocaleString(locale)}</td>
              <td className="num"><strong>{formatEur(Math.round(r.median), locale)}</strong></td>
              <td className="num">{formatEur(Math.round(r.p25), locale)} – {formatEur(Math.round(r.p75), locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SalesTable({ rows, locale, withDept = false }: { rows: Row[]; locale: Locale; withDept?: boolean }) {
  const d = t3(locale);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead><tr><th>{d.date}</th><th>{d.activity}</th><th>{d.city}</th><th className="num">{d.price}</th><th></th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="nowrap">{fmtDate(r.pub_date, locale)}</td>
              <td lang="fr">{r.activity}</td>
              <td lang="fr">{r.city}{withDept && r.dept ? ` (${r.dept})` : ''}</td>
              <td className="num"><strong>{formatEur(r.price_eur, locale)}</strong></td>
              <td className="nowrap">{r.url ? <a href={r.url} rel="noopener nofollow" target="_blank">{d.notice} ↗</a> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SourceNote({ locale }: { locale: Locale }) {
  const d = t3(locale);
  return <p className="muted small"><a href={BODACC_URL} rel="noopener" target="_blank">BODACC ↗</a> {d.source}</p>;
}
