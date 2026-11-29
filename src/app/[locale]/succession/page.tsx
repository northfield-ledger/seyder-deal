import type { Metadata } from 'next';
import Link from 'next/link';
import { abs, href, Locale } from '@/lib/i18n';
import { sectorName } from '@/lib/taxonomy';
import { MIN_AGE, successionStats } from '@/lib/succession';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale }> };

const TITLE = 'PME à transmettre en France : la carte par département et par secteur';
const DESC = 'Combien de PME de 10 à 99 salariés sont dirigées uniquement par des dirigeants de 60 ans ou plus ? Chiffres par département et par secteur, tirés du registre officiel.';

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const s = await successionStats().catch(() => null);
  // Page de données françaises : seule la version française est indexée, et seulement quand le relevé est assez fourni.
  return { title: TITLE, description: DESC, alternates: { canonical: abs(href('fr', 'succession')) }, robots: locale === 'fr' && s && s.total >= 500 ? undefined : { index: false, follow: true } };
}

export default async function Succession({ params }: P) {
  const { locale } = await params;
  const s = await successionStats();
  const max = Math.max(1, ...s.depts.map((d) => d.n));
  return (
    <div className="wrap section">
      <h1>PME à transmettre : où sont les dirigeants de {MIN_AGE} ans et plus ?</h1>
      <p className="lead">En France, des dizaines de milliers de PME sont dirigées par des personnes qui approchent de la retraite, sans successeur inscrit au registre. La plupart ne publieront jamais d’annonce. Cette page compte ces sociétés, département par département.</p>
      {locale !== 'fr' && <p className="muted">This page covers French companies and is available in French only.</p>}
      {s.total === 0 ? <p className="empty">Le relevé est en cours de constitution. Revenez dans quelques jours.</p> : (
        <>
          <p className="kpis">
            <span><strong>{s.total.toLocaleString('fr')}</strong> sociétés de 10 à 99 salariés dont tous les dirigeants ont {MIN_AGE} ans ou plus</span>
            <span>dont <strong>{s.withAccounts.toLocaleString('fr')}</strong> avec comptes publiés</span>
            {!s.done && <span>Relevé en cours : {s.progress} départements</span>}
          </p>
          <h2>Par secteur</h2>
          <ul className="depts">{s.sectors.map((x) => <li key={x.k}>{sectorName(x.k, 'fr')}<span className="muted"> · {x.n.toLocaleString('fr')}</span></li>)}</ul>
          <h2>Par département</h2>
          <div className="table-wrap"><table className="data"><thead><tr><th>Département</th><th className="num">Sociétés</th><th></th></tr></thead>
            <tbody>{s.depts.map((d) => <tr key={d.k}><td>{d.k}</td><td className="num">{d.n.toLocaleString('fr')}</td><td style={{ width: '60%' }}><span style={{ display: 'block', height: 8, borderRadius: 4, background: 'currentColor', opacity: 0.25, width: `${Math.round((d.n / max) * 100)}%` }} /></td></tr>)}</tbody>
          </table></div>
        </>
      )}
      <h2>Vous dirigez une de ces entreprises ?</h2>
      <p>Une transmission se prépare deux à trois ans à l’avance. Commencez par une estimation, puis publiez une annonce anonyme quand vous êtes prêt : votre nom et celui de la société n’apparaissent pas.</p>
      <p className="cta-row"><Link className="btn" href={href(locale, 'valuation')}>Estimer mon entreprise</Link><Link className="btn ghost" href={href(locale, 'sell')}>Publier une annonce anonyme</Link></p>
      <h2>Vous cherchez une entreprise à reprendre ?</h2>
      <p>Aucune de ces sociétés n’est présentée ici comme à vendre : nous ne publions que des chiffres. Quand un dirigeant accepte d’ouvrir son dossier, l’annonce paraît sur la plateforme.</p>
      <p className="cta-row"><Link className="btn ghost" href={href(locale, 'listings')}>Voir les annonces</Link><Link className="btn ghost" href={href(locale, 'account')}>Créer un compte</Link></p>
      <h2>Méthode</h2>
      <p className="small muted">Source : API Recherche d’entreprises de l’État (répertoire Sirene et Registre national des entreprises), Licence Ouverte 2.0. Sont comptées les sociétés actives de 10 à 99 salariés dont tous les dirigeants personnes physiques déclarés ont {MIN_AGE} ans ou plus. Un âge élevé ne signifie pas qu’une cession est prévue. Aucune société ni aucun dirigeant n’est nommé, et les cases de moins de 10 sociétés ne sont pas affichées. D’après Bpifrance Le Lab (2025), environ 26 000 transmissions d’entreprises d’au moins un salarié se réalisent chaque année pour un potentiel de 74 000.</p>
    </div>
  );
}
