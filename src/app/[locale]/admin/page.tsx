import type { Metadata } from 'next';
import { adminLogin, isAdmin, moderate, moderateAll, removeCompany } from '@/lib/actions';
import { DEMO_MODE, pendingListings, recentLeads } from '@/lib/store';
import { formatEur } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Modération', robots: { index: false, follow: false } };

export default async function Admin() {
  if (!(await isAdmin())) {
    return (
      <div className="wrap section narrow">
        <h1>Modération</h1>
        <form className="form" action={adminLogin}>
          <label>Jeton administrateur<input name="token" type="password" required autoComplete="off" /></label>
          <button className="btn" type="submit">Entrer</button>
        </form>
      </div>
    );
  }
  const [items, leads] = await Promise.all([pendingListings(), recentLeads()]);
  return (
    <div className="wrap section">
      <h1>Annonces en attente ({items.length})</h1>
      {DEMO_MODE && <p className="err">Aucune base de données configurée (DATABASE_URL).</p>}
      <form className="cta-row" action={removeCompany} style={{ margin: '8px 0 16px' }}>
        <label>Retirer une société des procédures (demande RGPD) : <input name="siren" placeholder="SIREN ou EE:12345678" maxLength={30} required /></label>
        <button className="btn small ghost">Retirer définitivement</button>
      </form>
      {Object.entries(items.reduce<Record<string, number>>((m, l) => { if (l.contact_email) m[l.contact_email] = (m[l.contact_email] || 0) + 1; return m; }, {})).filter(([, n]) => n >= 5).map(([email, n]) => (
        <div key={email} className="cta-row" style={{ margin: '8px 0' }}>
          <span>{email} : {n} annonces</span>
          <form action={moderateAll}><input type="hidden" name="email" value={email} /><input type="hidden" name="status" value="published" /><button className="btn small">Tout publier</button></form>
          <form action={moderateAll}><input type="hidden" name="email" value={email} /><input type="hidden" name="status" value="rejected" /><button className="btn small ghost">Tout refuser</button></form>
        </div>
      ))}
      {items.map((l) => (
        <article key={l.id} className="card">
          <div className="card-meta"><span>{l.country} {l.region} / {l.sector} / {l.lang}</span><span>{formatEur(l.price_eur, 'fr') || 'prix non indiqué'}</span></div>
          <h3>{l.title}</h3>
          <p>{l.summary}</p>
          {l.description && <p className="muted">{l.description}</p>}
          <p className="small">{l.contact_name} · {l.contact_email}</p>
          <div className="cta-row">
            <form action={moderate}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="published" /><button className="btn small">Publier</button></form>
            <form action={moderate}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value="rejected" /><button className="btn small ghost">Refuser</button></form>
          </div>
        </article>
      ))}
      <h2 style={{ marginTop: 40 }}>Contacts reçus ({leads.length})</h2>
      {leads.map((l) => (
        <article key={l.id} className="card">
          <div className="card-meta"><span>{l.kind} / {l.locale}</span><span>{new Date(l.created_at).toLocaleString('fr-FR')}</span></div>
          <h3>{l.name || '(sans nom)'} · {l.email}</h3>
          <p className="small">{JSON.stringify(l.payload)}</p>
        </article>
      ))}
    </div>
  );
}
