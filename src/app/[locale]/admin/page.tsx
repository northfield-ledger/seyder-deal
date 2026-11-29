import type { Metadata } from 'next';
import { adminLogin, isAdmin, moderate, moderateAll, removeCompany } from '@/lib/actions';
import { adminStats, DEMO_MODE, pendingListings, recentLeads } from '@/lib/store';
import { formatEur } from '@/lib/i18n';
import { successionStats } from '@/lib/succession';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Modération', robots: { index: false, follow: false } };

export default async function Admin() {
  if (!(await isAdmin())) {
    return (
      <div className="wrap section narrow">
        <h1>Back-office</h1>
        <p className="muted">Équipe Seyder : connectez-vous avec votre compte sur <a href="/fr/compte">Mon compte</a>, ou saisissez le jeton.</p>
        <form className="form" action={adminLogin}>
          <label>Jeton administrateur<input name="token" type="password" required autoComplete="off" /></label>
          <button className="btn" type="submit">Entrer</button>
        </form>
      </div>
    );
  }
  const [items, leads, stats, succ] = await Promise.all([pendingListings(), recentLeads(), adminStats(), successionStats()]);
  return (
    <div className="wrap section">
      <h1>Back-office</h1>
      <dl className="facts">
        <div><dt>Comptes</dt><dd>{stats.users}</dd></div>
        <div><dt>Annonces en ligne</dt><dd>{stats.published}</dd></div>
        <div><dt>En attente</dt><dd>{stats.pending}</dd></div>
        <div><dt>Visites d'annonces</dt><dd>{stats.views}</dd></div>
        <div><dt>Demandes de contact</dt><dd>{stats.inquiries}</dd></div>
        <div><dt>Contacts simulateurs</dt><dd>{stats.leads}</dd></div>
      </dl>
      <h2>Repérage : PME à transmettre</h2>
      <p className="small muted">Sociétés de 10 à 99 salariés dont tous les dirigeants ont 60 ans ou plus (registre officiel). Liste interne : ne jamais présenter une société comme à céder sans l’accord de son dirigeant.</p>
      <dl className="facts">
        <div><dt>Sociétés repérées</dt><dd>{succ.total.toLocaleString('fr')}</dd></div>
        <div><dt>Avec comptes publiés</dt><dd>{succ.withAccounts.toLocaleString('fr')}</dd></div>
        <div><dt>Départements parcourus</dt><dd>{succ.progress}</dd></div>
      </dl>
      {succ.error && <p className="small muted">Dernière erreur : {succ.error}</p>}
      <form className="band-form" action="/api/succession" method="get">
        <label>Département<select name="dept"><option value="">Tous</option>{succ.depts.map((d) => <option key={d.k} value={d.k}>{d.k} ({d.n})</option>)}</select></label>
        <label>Secteur<select name="sector"><option value="">Tous</option>{succ.sectors.map((s) => <option key={s.k} value={s.k}>{s.k} ({s.n})</option>)}</select></label>
        <button className="btn small" type="submit">Exporter en CSV</button>
      </form>
      <h2>Annonces en attente ({items.length})</h2>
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
