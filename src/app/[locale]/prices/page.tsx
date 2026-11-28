import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, formatEur, href, Locale } from '@/lib/i18n';
import { t3 } from '@/lib/dict3';
import { bodaccOverview, deptSlug } from '@/lib/bodacc';
import { fmtDate, SalesTable, SectorTable, SourceNote } from '@/components/prices';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t3(locale);
  const o = await bodaccOverview();
  return {
    title: d.title,
    description: d.description,
    alternates: alternates(locale, (l) => href(l, 'prices')),
    robots: o.priced >= 100 ? undefined : { index: false, follow: true }, // pas de page vide dans l'index
  };
}

export default async function Prices({ params }: P) {
  const { locale } = await params;
  const d = t3(locale);
  const o = await bodaccOverview();
  return (
    <div className="wrap section">
      <h1>{d.title}</h1>
      <p className="lead">{d.intro}</p>
      {!o.priced ? (
        <p className="empty">{d.empty}</p>
      ) : (
        <>
          <p className="kpis">
            <span><strong>{o.priced.toLocaleString(locale)}</strong> {d.kpiSales}</span>
            <span>{d.kpiSince} <strong>{fmtDate(o.first, locale)}</strong></span>
            <span>{d.kpiUpdated} : <strong>{fmtDate(o.last, locale)}</strong></span>
          </p>
          <h2>{d.bySector}</h2>
          <SectorTable rows={o.sectors} locale={locale} />
          <p className="muted small">{d.rangeNote}</p>
          <p><Link className="btn" href={href(locale, 'valuation')}>{d.cta}</Link></p>
          <h2>{d.byDept}</h2>
          <ul className="depts">
            {o.depts.map((x) => (
              <li key={x.k}>
                <Link href={href(locale, 'prices', deptSlug(x.k, x.name))}>{x.k} {x.name}</Link>
                <span className="muted"> {formatEur(Math.round(x.median), locale)} · {x.n.toLocaleString(locale)}</span>
              </li>
            ))}
          </ul>
          <h2>{d.recent}</h2>
          <SalesTable rows={o.recent} locale={locale} withDept />
        </>
      )}
      <SourceNote locale={locale} />
    </div>
  );
}
