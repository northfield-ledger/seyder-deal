import type { Metadata } from 'next';
import { bodaccStatus } from '@/lib/bodacc';
import { db } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'État des données', robots: { index: false, follow: false } };

// Page technique : état des synchronisations. Aucune donnée privée.
export default async function Status() {
  const s = (await bodaccStatus().catch((e) => ({ error: (e as Error).message }))) as Record<string, unknown>;
  delete s.sample;
  const alerts = db ? (await db<{ n: number; c: number }[]>`select count(*)::int as n, count(*) filter (where confirmed)::int as c from proc_alerts`.catch(() => [{ n: 0, c: 0 }]))[0] : { n: 0, c: 0 };
  const accounts = db ? (await db<{ n: number; v2: number }[]>`select count(*) filter (where fin is not null)::int as n, count(*) filter (where v >= 2)::int as v2 from bodacc_proc`.catch(() => [{ n: 0, v2: 0 }]))[0] : { n: 0, v2: 0 };
  const rows: [string, unknown][] = [
    ...Object.entries(s).map(([k, v]) => [k, typeof v === 'object' && v ? JSON.stringify(v) : v] as [string, unknown]),
    ['societes_avec_comptes', accounts.n],
    ['societes_enrichies_v2', accounts.v2],
    ['alertes_inscrites', alerts.n],
    ['alertes_confirmees', alerts.c],
    ['mail_configure', process.env.RESEND_API_KEY && process.env.MAIL_FROM ? 'oui' : 'non'],
  ];
  return (
    <div className="wrap section narrow">
      <h1>État des données</h1>
      <table className="data"><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{String(v ?? '')}</td></tr>)}</tbody></table>
    </div>
  );
}
