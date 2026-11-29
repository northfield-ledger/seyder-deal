"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Générateur d'offre de reprise (plan de cession, art. L. 642-2 du code de commerce).
 * Tout se passe dans le navigateur : aucune donnée saisie n'est envoyée au serveur.
 */
type F = Record<string, string>;
type Field = { k: string; label: string; hint?: string; long?: boolean; req?: boolean };
type Section = { id: string; title: string; legal?: string; fields: Field[] };

const SECTIONS: Section[] = [
  { id: 'proc', title: 'La procédure', fields: [
    { k: 'debtor', label: 'Société en procédure (dénomination)', req: true },
    { k: 'debtorSiren', label: 'SIREN de la société' },
    { k: 'court', label: 'Tribunal saisi', hint: 'Ex. Tribunal des activités économiques de Paris', req: true },
    { k: 'procType', label: 'Procédure', hint: 'Redressement judiciaire ou liquidation judiciaire', req: true },
    { k: 'organs', label: "Destinataire de l'offre", hint: "Administrateur judiciaire et/ou liquidateur, nom et étude", req: true },
    { k: 'deadline', label: 'Date limite de dépôt des offres', hint: 'Fixée par le tribunal ou dans l’appel d’offres', req: true },
  ] },
  { id: 'author', title: "L'auteur de l'offre", fields: [
    { k: 'buyer', label: 'Dénomination ou nom du candidat', req: true },
    { k: 'buyerForm', label: 'Forme, capital, SIREN, siège', req: true },
    { k: 'buyerRep', label: 'Représentant légal et qualité', req: true },
    { k: 'buyerBiz', label: 'Activité, chiffre d’affaires, effectif, expérience du secteur', long: true, req: true },
    { k: 'subst', label: 'Faculté de substitution', hint: 'Ex. société à constituer, détenue à 100 % par le candidat, qui reste garant solidaire' },
  ] },
  { id: 's1', title: '1. Périmètre de la reprise', legal: 'L. 642-2, II, 1° : désignation précise des biens, des droits et des contrats inclus dans l’offre', fields: [
    { k: 'intangible', label: 'Éléments incorporels repris', hint: 'Clientèle, nom commercial, marques, brevets, logiciels, droit au bail...', long: true, req: true },
    { k: 'tangible', label: 'Éléments corporels repris', hint: 'Matériels, véhicules, agencements, selon inventaire', long: true, req: true },
    { k: 'stock', label: 'Stocks', hint: 'Repris ou non, mode de valorisation' },
    { k: 'contracts', label: 'Contrats dont le transfert est demandé', hint: 'Bail, crédit-bail, locations, fournisseurs, clients, licences', long: true, req: true },
    { k: 'excluded', label: 'Éléments expressément exclus', long: true },
  ] },
  { id: 's2', title: '2. Projet et prévisions', legal: 'L. 642-2, II, 2° : prévisions d’activité et de financement', fields: [
    { k: 'project', label: 'Projet de reprise', hint: 'Diagnostic des difficultés, plan d’action, synergies', long: true, req: true },
    { k: 'forecast', label: 'Prévisions d’activité sur 3 ans', hint: 'Chiffre d’affaires, marge, résultat par année', long: true, req: true },
    { k: 'funding', label: 'Plan de financement', hint: 'Besoin en fonds de roulement, investissements, ressources', long: true, req: true },
  ] },
  { id: 's3', title: '3. Prix et financement', legal: 'L. 642-2, II, 3° : prix offert, modalités de règlement, qualité des apporteurs de capitaux et de leurs garants ; conditions et durée de l’emprunt éventuel', fields: [
    { k: 'price', label: 'Prix offert (€, hors droits et frais)', req: true },
    { k: 'priceSplit', label: 'Ventilation du prix', hint: 'Incorporel / corporel / stocks', req: true },
    { k: 'payment', label: 'Modalités de règlement', hint: 'Ex. comptant à la signature des actes de cession', req: true },
    { k: 'capital', label: 'Apporteurs de capitaux et garants', long: true, req: true },
    { k: 'loan', label: 'Emprunt', hint: 'Montant, banque, durée, taux, état de l’accord. Indiquer « aucun » sinon', req: true },
  ] },
  { id: 's4', title: '4. Date de réalisation', legal: 'L. 642-2, II, 4° : date de réalisation de la cession', fields: [
    { k: 'date', label: 'Date d’entrée en jouissance et de réalisation', hint: 'Ex. au lendemain du jugement arrêtant le plan', req: true },
  ] },
  { id: 's5', title: '5. Emploi', legal: 'L. 642-2, II, 5° : niveau et perspectives d’emploi justifiés par l’activité', fields: [
    { k: 'jobsNow', label: 'Effectif actuel de l’entreprise', req: true },
    { k: 'jobsKept', label: 'Postes repris, par catégorie professionnelle', long: true, req: true },
    { k: 'jobsPlan', label: 'Perspectives d’emploi et sort des droits acquis', hint: 'Embauches prévues, congés payés, ancienneté', long: true, req: true },
  ] },
  { id: 's6', title: '6. Garanties', legal: 'L. 642-2, II, 6° : garanties souscrites en vue d’assurer l’exécution de l’offre', fields: [
    { k: 'guarantee', label: 'Garanties d’exécution', hint: 'Chèque de banque, garantie à première demande, séquestre, attestation de fonds', long: true, req: true },
  ] },
  { id: 's7', title: '7. Cessions d’actifs prévues', legal: 'L. 642-2, II, 7° : prévisions de cession d’actifs au cours des deux années suivant la cession', fields: [
    { k: 'disposals', label: 'Cessions d’actifs envisagées dans les deux ans', hint: 'Indiquer « aucune » le cas échéant', req: true },
  ] },
  { id: 's8', title: '8. Durée des engagements', legal: 'L. 642-2, II, 8° : durée de chacun des engagements pris par l’auteur de l’offre', fields: [
    { k: 'commit', label: 'Engagements et durée de chacun', hint: 'Maintien des emplois, maintien du site, poursuite de l’activité, inaliénabilité', long: true, req: true },
  ] },
  { id: 's9', title: '9. Garanties financières environnementales', legal: 'L. 642-2, II, 9° : modalités de financement des garanties financières requises au titre des articles L. 516-1 et L. 516-2 du code de l’environnement', fields: [
    { k: 'env', label: 'Installations concernées et financement', hint: 'Indiquer « non concerné » si l’activité n’y est pas soumise', req: true },
  ] },
  { id: 'misc', title: 'Conditions et déclarations', fields: [
    { k: 'conditions', label: 'Conditions suspensives', hint: 'Les tribunaux privilégient les offres sans condition. Indiquer « aucune » le cas échéant', long: true },
    { k: 'liberal', label: 'Qualification professionnelle du cessionnaire', hint: 'Uniquement si le débiteur exerce une profession libérale réglementée (L. 642-2, III)' },
  ] },
];

export const ANNEXES = [
  'Extrait Kbis de moins de trois mois et statuts du candidat',
  'Pièce d’identité du représentant légal',
  'Trois derniers bilans du candidat et de ses garants',
  'Attestation bancaire de disponibilité des fonds, accord de prêt le cas échéant',
  'Prévisionnel détaillé sur trois ans et plan de financement',
  'Liste nominative des contrats dont le transfert est demandé',
  'Liste des postes repris par catégorie professionnelle',
  'Garantie d’exécution (chèque de banque ou garantie à première demande)',
  'Attestation d’indépendance au regard de l’article L. 642-3 du code de commerce',
];

const KEY = 'sd_offer_v1';

export function OfferBuilder({ initial, onChange, annex }: { initial?: F; onChange?: (f: F) => void; annex?: React.ReactNode } = {}) {
  const [f, setF] = useState<F>(initial || {});
  const [doc, setDoc] = useState(false);
  useEffect(() => {
    if (initial) return; // mode dossier : les données viennent du compte
    const init: F = {};
    try { Object.assign(init, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* stockage indisponible */ }
    const q = new URLSearchParams(location.search);
    for (const k of ['debtor', 'debtorSiren', 'court']) { const v = q.get(k); if (v && !init[k]) init[k] = v.slice(0, 200); }
    setF(init);
  }, [initial]);
  // Valeurs poussées par le prévisionnel du dossier.
  useEffect(() => { if (initial) setF(initial); }, [initial]);
  const set = (k: string, v: string) => {
    const n = { ...f, [k]: v };
    setF(n);
    if (onChange) onChange(n);
    else try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* stockage indisponible */ }
  };
  const required = useMemo(() => SECTIONS.flatMap((s) => s.fields.filter((x) => x.req)), []);
  const missing = required.filter((x) => !(f[x.k] || '').trim());
  const done = required.length - missing.length;
  const today = new Date().toLocaleDateString('fr-FR');
  const docRef = useRef<HTMLElement>(null);
  /** Fichier Word : document HTML au format reconnu par Word, LibreOffice, Pages et Google Docs, entièrement modifiable. */
  const downloadWord = () => {
    if (!docRef.current) return;
    const css = 'body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}h2{font-size:16pt;text-align:center}h3{font-size:12.5pt;border-bottom:1px solid #999;margin-top:18pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3pt 6pt;font-size:10pt}td.num,th.num{text-align:right}.small{font-size:9.5pt;color:#555}.todo{color:#b42318}@page{margin:2.2cm}';
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Offre de reprise</title><style>${css}</style></head><body>${docRef.current.innerHTML}</body></html>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/msword' }));
    a.download = `offre-de-reprise-${(f.debtor || 'dossier').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'dossier'}.doc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  if (doc) {
    return (
      <div>
        <p className="cta-row noprint">
          <button className="btn" type="button" onClick={() => window.print()}>Imprimer ou enregistrer en PDF</button>
          {onChange && <button className="btn" type="button" onClick={downloadWord}>Télécharger en Word</button>}
          <button className="btn ghost" type="button" onClick={() => setDoc(false)}>Modifier</button>
        </p>
        {missing.length > 0 && <p className="err noprint">{missing.length} rubrique(s) obligatoire(s) encore vide(s) : elles apparaissent « À compléter » dans le document.</p>}
        {!onChange && <p className="small muted noprint">Avec un compte gratuit : dossier enregistré, prévisionnel sur 3 ans joint à l’offre et téléchargement en Word.</p>}
        <article className="offer-doc" ref={docRef}>
          <p className="small">{f.buyer || '[Candidat]'}<br />{f.buyerForm}</p>
          <p className="small" style={{ textAlign: 'right' }}>À l’attention de {f.organs || '[administrateur judiciaire / liquidateur]'}<br />Le {today}</p>
          <h2>Offre de reprise en plan de cession</h2>
          <p><strong>{f.debtor || '[Société]'}</strong>{f.debtorSiren ? ` (SIREN ${f.debtorSiren})` : ''}<br />{f.procType || '[Procédure]'} ouverte devant le {f.court || '[tribunal]'}<br />Date limite de dépôt des offres : {f.deadline || '[date]'}</p>
          <p>La présente offre est établie conformément aux articles L. 642-1 et suivants du code de commerce. Elle comporte les indications exigées par l’article L. 642-2, II.</p>
          {SECTIONS.filter((s) => s.id !== 'proc').map((s) => (
            <section key={s.id}>
              <h3>{s.title}</h3>
              {s.legal && <p className="small muted">{s.legal}</p>}
              {s.fields.map((x) => {
                const v = (f[x.k] || '').trim();
                if (!v && !x.req) return null;
                return <p key={x.k}><strong>{x.label} :</strong><br />{v ? v.split('\n').map((line, i) => <span key={i}>{line}<br /></span>) : <em className="todo">À compléter</em>}</p>;
              })}
            </section>
          ))}
          <section>
            <h3>Portée de l’offre</h3>
            <p>Le candidat reconnaît que l’offre ne peut être ni modifiée, sauf dans un sens plus favorable aux objectifs de l’article L. 642-1, ni retirée, et qu’elle le lie jusqu’à la décision du tribunal arrêtant le plan (article L. 642-2, V).</p>
            <p>Le candidat a noté qu’aucune modification ne peut être apportée à l’offre moins de deux jours ouvrés avant l’audience d’examen des offres, à peine d’irrecevabilité (article R. 642-1 du code de commerce).</p>
            <p>Le candidat déclare ne pas être frappé par les interdictions d’acquérir prévues à l’article L. 642-3 du code de commerce.</p>
          </section>
          <section>
            <h3>Pièces annexées</h3>
            <ul>{ANNEXES.map((a) => <li key={a}>{a}</li>)}</ul>
          </section>
          {annex}
          <p style={{ marginTop: 32 }}>Fait à ....................., le {today}<br /><br />{f.buyer || '[Candidat]'}, représenté par {f.buyerRep || '[représentant]'}<br />Signature :</p>
        </article>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); setDoc(true); window.scrollTo(0, 0); }}>
      <p className="ok" role="status">Rubriques obligatoires remplies : {done} / {required.length}. {onChange ? 'Vos saisies sont enregistrées dans votre dossier, visibles de vous seul.' : 'Vos saisies restent dans votre navigateur, rien n’est envoyé.'}</p>
      {SECTIONS.map((s) => (
        <fieldset key={s.id}>
          <legend>{s.title}</legend>
          {s.legal && <p className="small muted">{s.legal}</p>}
          {s.fields.map((x) => (
            <label key={x.k}>{x.label}{x.req ? ' *' : ''}
              {x.long
                ? <textarea rows={4} maxLength={6000} value={f[x.k] || ''} onChange={(e) => set(x.k, e.target.value)} />
                : <input maxLength={400} value={f[x.k] || ''} onChange={(e) => set(x.k, e.target.value)} />}
              {x.hint && <small>{x.hint}</small>}
            </label>
          ))}
        </fieldset>
      ))}
      <button className="btn" type="submit">Générer le dossier</button>
    </form>
  );
}
