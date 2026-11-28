import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t5 } from '@/lib/dict5';
import { deptSlug, procOverview } from '@/lib/bodacc';
import { fmtDate } from '@/components/prices';
import { ProcTable } from '@/components/proc';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t5(locale);
  const o = await procOverview();
  return {
    title: d.title,
    description: d.description,
    alternates: alternates(locale, (l) => href(l, 'distressed')),
    robots: o.total >= 50 ? undefined : { index: false, follow: true },
  };
}

export default async function Distressed({ params }: P) {
  const { locale } = await params;
  const d = t5(locale);
  const o = await procOverview();
  return (
    <div className="wrap section">
      <h1>{d.title}</h1>
      <p className="lead">{d.intro}</p>
      <p className="muted small">{d.warn}</p>
      {!o.total ? (
        <p className="empty">{d.empty}</p>
      ) : (
        <>
          <p className="kpis">
            <span><strong>{o.total.toLocaleString(locale)}</strong> {d.kpi}</span>
            {(['rj', 'sv', 'lj'] as const).map((k) => o.byKind[k] ? <span key={k}>{d.kinds[k]} : <strong>{o.byKind[k].toLocaleString(locale)}</strong></span> : null)}
            <span>{d.updated} : <strong>{fmtDate(o.last, locale)}</strong></span>
          </p>
          <h2>{d.operating}</h2>
          <ProcTable rows={o.recent} locale={locale} withDept />
          <p><Link className="btn" href={href(locale, 'confidential')}>{d.cta}</Link></p>
          <h2>{d.byDept}</h2>
          <ul className="depts">
            {o.depts.map((x) => (
              <li key={x.k}><Link href={href(locale, 'distressed', deptSlug(x.k, x.name))}>{x.k} {x.name}</Link><span className="muted"> · {x.n.toLocaleString(locale)}</span></li>
            ))}
          </ul>
        </>
      )}
      <p className="muted small">{d.source}</p>
    </div>
  );
}
