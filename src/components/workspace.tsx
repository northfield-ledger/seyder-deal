"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ANNEXES, OfferBuilder } from './offer-builder';

/**
 * Espace de travail d'un dossier de reprise : offre (art. L. 642-2), prévisionnel sur 3 ans,
 * plan de financement, pièces à réunir, calendrier. Tout est enregistré dans le compte.
 */
type Map = Record<string, string>;
export type WorkspaceData = { offer?: Map; bp?: Map; docs?: Record<string, boolean>; deadline?: string };
type Company = { siren: string; name: string; tribunal: string | null; kind: string; ca: number | null; isFr: boolean };

const BP_FIELDS: [string, string, string][] = [
  ['ca0', 'Chiffre d’affaires repris, année de référence (€)', ''],
  ['g1', 'Évolution du CA année 1 (%)', '0'], ['g2', 'Évolution du CA année 2 (%)', '3'], ['g3', 'Évolution du CA année 3 (%)', '3'],
  ['gm', 'Marge brute (% du CA)', '40'],
  ['ext', 'Charges externes dont loyers (€ par an)', ''],
  ['staff', 'Nombre de salariés repris', ''], ['cost', 'Coût moyen chargé par salarié (€ par an)', '42000'],
  ['dep', 'Dotations aux amortissements (€ par an)', '0'],
  ['tax', 'Taux d’impôt sur les sociétés (%)', '25'],
  ['price', 'Prix offert (€)', ''], ['fees', 'Frais d’acquisition et de conseil (€)', '0'],
  ['capex', 'Investissements de redémarrage (€)', '0'], ['wc', 'Besoin en fonds de roulement à reconstituer (€)', ''],
  ['equity', 'Apport en fonds propres (€)', ''], ['loan', 'Emprunt bancaire (€)', '0'],
  ['rate', 'Taux de l’emprunt (%)', '4.5'], ['years', 'Durée de l’emprunt (années)', '7'],
];
const num = (v: string | undefined) => { const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const eur = (n: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';

export function computeBp(b: Map) {
  const v = (k: string) => num(b[k] ?? BP_FIELDS.find((f) => f[0] === k)?.[2]);
  const uses = v('price') + v('fees') + v('capex') + v('wc');
  const sources = v('equity') + v('loan');
  const r = v('rate') / 100;
  const n = Math.max(1, Math.round(v('years')));
  const annuity = v('loan') > 0 ? (r > 0 ? (v('loan') * r) / (1 - Math.pow(1 + r, -n)) : v('loan') / n) : 0;
  let ca = v('ca0');
  let debt = v('loan');
  let cash = sources - uses + v('wc'); // le BFR financé reste dans l'entreprise
  const rows = [1, 2, 3].map((y) => {
    ca = ca * (1 + v(`g${y}`) / 100);
    const margin = (ca * v('gm')) / 100;
    const staff = v('staff') * v('cost');
    const ebe = margin - v('ext') - staff;
    const interest = y <= n ? debt * r : 0;
    const principal = y <= n ? Math.min(debt, annuity - interest) : 0;
    debt -= principal;
    const pre = ebe - v('dep') - interest;
    const tax = pre > 0 ? (pre * v('tax')) / 100 : 0;
    const net = pre - tax;
    const caf = net + v('dep');
    const flow = caf - principal;
    cash += flow;
    const dscr = interest + principal > 0 ? (ebe - tax) / (interest + principal) : null;
    return { y, ca, margin, ext: v('ext'), staff, ebe, dep: v('dep'), interest, pre, tax, net, caf, principal, flow, cash, dscr };
  });
  return { uses, sources, gap: sources - uses, annuity, rows, price: v('price'), fees: v('fees'), capex: v('capex'), wc: v('wc'), equity: v('equity'), loan: v('loan'), rate: v('rate'), years: n, staff: v('staff') };
}

function BpTables({ b }: { b: Map }) {
  const m = computeBp(b);
  const line = (label: string, pick: (r: (typeof m.rows)[number]) => number, strong = false) => (
    <tr><td>{strong ? <strong>{label}</strong> : label}</td>{m.rows.map((r) => <td key={r.y} className="num">{strong ? <strong>{eur(pick(r))}</strong> : eur(pick(r))}</td>)}</tr>
  );
  return (
    <>
      <h3>Plan de financement de la reprise</h3>
      <div className="table-wrap"><table className="data"><tbody>
        <tr><td>Prix offert</td><td className="num">{eur(m.price)}</td><td>Apport en fonds propres</td><td className="num">{eur(m.equity)}</td></tr>
        <tr><td>Frais d’acquisition</td><td className="num">{eur(m.fees)}</td><td>Emprunt bancaire ({m.years} ans, {m.rate} %)</td><td className="num">{eur(m.loan)}</td></tr>
        <tr><td>Investissements</td><td className="num">{eur(m.capex)}</td><td></td><td></td></tr>
        <tr><td>Besoin en fonds de roulement</td><td className="num">{eur(m.wc)}</td><td></td><td></td></tr>
        <tr><td><strong>Total des besoins</strong></td><td className="num"><strong>{eur(m.uses)}</strong></td><td><strong>Total des ressources</strong></td><td className="num"><strong>{eur(m.sources)}</strong></td></tr>
      </tbody></table></div>
      {Math.abs(m.gap) >= 1 && <p className={m.gap < 0 ? 'err' : 'small muted'}>{m.gap < 0 ? `Il manque ${eur(-m.gap)} de ressources : le plan n’est pas financé.` : `Excédent de ressources : ${eur(m.gap)}.`}</p>}
      <h3>Compte de résultat prévisionnel</h3>
      <div className="table-wrap"><table className="data">
        <thead><tr><th></th><th className="num">Année 1</th><th className="num">Année 2</th><th className="num">Année 3</th></tr></thead>
        <tbody>
          {line('Chiffre d’affaires', (r) => r.ca, true)}
          {line('Marge brute', (r) => r.margin)}
          {line('Charges externes', (r) => -r.ext)}
          {line('Charges de personnel', (r) => -r.staff)}
          {line('Excédent brut d’exploitation', (r) => r.ebe, true)}
          {line('Dotations aux amortissements', (r) => -r.dep)}
          {line('Intérêts d’emprunt', (r) => -r.interest)}
          {line('Impôt sur les sociétés', (r) => -r.tax)}
          {line('Résultat net', (r) => r.net, true)}
          {line('Capacité d’autofinancement', (r) => r.caf)}
          {line('Remboursement du capital emprunté', (r) => -r.principal)}
          {line('Trésorerie de fin d’année', (r) => r.cash, true)}
          <tr><td>Couverture de la dette (EBE après impôt / annuité)</td>{m.rows.map((r) => <td key={r.y} className="num">{r.dscr == null ? 'sans dette' : r.dscr.toFixed(2).replace('.', ',')}</td>)}</tr>
        </tbody>
      </table></div>
      {m.rows.some((r) => r.cash < 0) && <p className="err">La trésorerie passe sous zéro : un tribunal ou une banque rejettera ce plan en l’état.</p>}
      {m.rows.some((r) => r.dscr != null && r.dscr < 1.2) && <p className="err">Couverture de la dette inférieure à 1,2 sur au moins une année : marge de sécurité insuffisante pour une banque.</p>}
    </>
  );
}

export function Workspace({ company, initial, save }: { company: Company; initial: WorkspaceData; save: (ref: string, json: string) => Promise<{ ok: boolean }> }) {
  const [tab, setTab] = useState<'bp' | 'offer' | 'docs'>('bp');
  const [offer, setOffer] = useState<Map>(() => ({ debtor: company.name, debtorSiren: company.siren, court: company.tribunal || '', ...(initial.offer || {}) }));
  const [bp, setBp] = useState<Map>(() => ({ ...(company.ca ? { ca0: String(company.ca) } : {}), ...(initial.bp || {}) }));
  const [docs, setDocs] = useState<Record<string, boolean>>(initial.docs || {});
  const [deadline, setDeadline] = useState(initial.deadline || '');
  const [state, setState] = useState<'saved' | 'saving' | 'error'>('saved');
  const first = useRef(true);
  const payload = useMemo(() => JSON.stringify({ offer, bp, docs, deadline }), [offer, bp, docs, deadline]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setState('saving');
    const t = setTimeout(() => { save(company.siren, payload).then((r) => setState(r.ok ? 'saved' : 'error')).catch(() => setState('error')); }, 900);
    return () => clearTimeout(t);
  }, [payload, company.siren, save]);

  const m = useMemo(() => computeBp(bp), [bp]);
  const days = deadline ? Math.ceil((Date.parse(deadline) - Date.now()) / 86_400_000) : null;
  const pushToOffer = () => {
    const f = m.rows.map((r) => `Année ${r.y} : chiffre d’affaires ${eur(r.ca)}, excédent brut d’exploitation ${eur(r.ebe)}, résultat net ${eur(r.net)}`).join('\n');
    const fund = `Besoins : prix ${eur(m.price)}, frais ${eur(m.fees)}, investissements ${eur(m.capex)}, besoin en fonds de roulement ${eur(m.wc)}, soit ${eur(m.uses)}.\nRessources : apport ${eur(m.equity)}, emprunt ${eur(m.loan)}, soit ${eur(m.sources)}.\nTrésorerie prévisionnelle en fin d’année 3 : ${eur(m.rows[2].cash)}.`;
    setOffer((o) => ({ ...o, forecast: f, funding: fund, price: m.price ? String(Math.round(m.price)) : o.price || '', loan: m.loan ? `${eur(m.loan)} sur ${m.years} ans au taux de ${m.rate} %` : 'aucun', jobsKept: o.jobsKept || (m.staff ? `${m.staff} postes repris` : '') }));
    setTab('offer');
  };
  const docsDone = ANNEXES.filter((_, i) => docs[String(i)]).length;

  return (
    <div>
      <p className="kpis noprint">
        <span>{state === 'saved' ? 'Enregistré' : state === 'saving' ? 'Enregistrement...' : 'Échec de l’enregistrement : vérifiez votre connexion'}</span>
        <span>Pièces réunies : <strong>{docsDone} / {ANNEXES.length}</strong></span>
        {days != null && <span>Date limite de dépôt : <strong>{days >= 0 ? `dans ${days} jour${days > 1 ? 's' : ''}` : 'dépassée'}</strong></span>}
      </p>
      <p className="cta-row noprint">
        <button type="button" className={`btn small ${tab === 'bp' ? '' : 'ghost'}`} onClick={() => setTab('bp')}>1. Prévisionnel et financement</button>
        {company.isFr && <button type="button" className={`btn small ${tab === 'offer' ? '' : 'ghost'}`} onClick={() => setTab('offer')}>2. Offre de reprise</button>}
        <button type="button" className={`btn small ${tab === 'docs' ? '' : 'ghost'}`} onClick={() => setTab('docs')}>3. Pièces et calendrier</button>
      </p>

      {tab === 'bp' && (
        <div>
          <form className="form noprint" onSubmit={(e) => e.preventDefault()}>
            <fieldset><legend>Hypothèses</legend>
              <div className="grid2">
                {BP_FIELDS.map(([k, label, def]) => (
                  <label key={k}>{label}<input inputMode="decimal" maxLength={15} value={bp[k] ?? def} onChange={(e) => setBp({ ...bp, [k]: e.target.value })} /></label>
                ))}
              </div>
            </fieldset>
          </form>
          <BpTables b={bp} />
          <p className="small muted">Calcul simplifié : annuités constantes, impôt au taux saisi sur le résultat positif, sans report de déficit ni TVA. À faire valider par un expert-comptable avant dépôt.</p>
          <p className="cta-row noprint">
            {company.isFr && <button type="button" className="btn" onClick={pushToOffer}>Reporter ces chiffres dans l’offre</button>}
            <button type="button" className="btn ghost" onClick={() => window.print()}>Imprimer le prévisionnel</button>
          </p>
        </div>
      )}

      {tab === 'offer' && company.isFr && <OfferBuilder initial={offer} onChange={setOffer} annex={<section><h3>Annexe : prévisionnel et plan de financement</h3><BpTables b={bp} /></section>} />}

      {tab === 'docs' && (
        <div className="form">
          <label>Date limite de dépôt des offres<input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /><small>Elle figure dans l’annonce du mandataire ou le jugement. Aucune modification de l’offre n’est admise moins de deux jours ouvrés avant l’audience.</small></label>
          <fieldset><legend>Pièces à joindre</legend>
            {ANNEXES.map((a, i) => (
              <label key={a} className="check"><input type="checkbox" checked={!!docs[String(i)]} onChange={(e) => setDocs({ ...docs, [String(i)]: e.target.checked })} /> {a}</label>
            ))}
          </fieldset>
          <fieldset><legend>Étapes</legend>
            <ol className="small">
              <li>Demander le dossier de présentation au mandataire, contre engagement de confidentialité.</li>
              <li>Visiter le site, rencontrer le dirigeant et les représentants du personnel.</li>
              <li>Construire le prévisionnel et boucler le financement (onglet 1).</li>
              <li>Rédiger l’offre avec les neuf mentions obligatoires (onglet 2).</li>
              <li>Réunir les pièces et la garantie, déposer avant la date limite.</li>
              <li>Améliorer l’offre si besoin, au plus tard deux jours ouvrés avant l’audience.</li>
              <li>Présenter l’offre à l’audience du tribunal.</li>
            </ol>
          </fieldset>
        </div>
      )}
    </div>
  );
}
