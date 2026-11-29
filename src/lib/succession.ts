import { db } from './store';
import { sectorFromNaf } from './bodacc';

/**
 * Repérage des PME françaises probablement à transmettre dans les années qui viennent :
 * sociétés de 10 à 99 salariés dont TOUS les dirigeants personnes physiques ont 60 ans ou plus
 * (aucun successeur plus jeune au registre).
 *
 * Source : API Recherche d'entreprises de l'État (Sirene et RNE), Licence Ouverte 2.0, sans clé.
 * - Usage public : uniquement des statistiques agrégées (jamais moins de 10 sociétés par case).
 * - Usage interne : liste de sociétés pour prendre contact avec le dirigeant ; une société n'est
 *   présentée comme « à céder » qu'après accord écrit de son dirigeant.
 * - Aucun nom ni date de naissance de personne n'est stocké : seulement l'âge du plus jeune dirigeant.
 */
const API = 'https://recherche-entreprises.api.gouv.fr/search';
export const MIN_AGE = 60;
const TRANCHES = ['11', '12', '21']; // 10-19, 20-49, 50-99 salariés
const DEPTS = [
  ...Array.from({ length: 19 }, (_, i) => String(i + 1).padStart(2, '0')), '2A', '2B',
  ...Array.from({ length: 75 }, (_, i) => String(i + 21)), '971', '972', '973', '974', '976',
];
const PER_PAGE = 25;
const MAX_PAGE = 400; // limite de l'API : 10 000 résultats par requête
const EVERY_MS = 4_000;
const REFRESH_DAYS = 30;

async function kvGet(k: string): Promise<string | null> {
  if (!db) return null;
  const r = await db<{ v: string }[]>`select v from kv where k = ${k}`;
  return r[0]?.v ?? null;
}
async function kvSet(k: string, v: string): Promise<void> {
  if (!db) return;
  await db`insert into kv (k, v) values (${k}, ${v}) on conflict (k) do update set v = excluded.v`;
}

type Dir = Record<string, unknown>;
/** Année de naissance d'un dirigeant personne physique, quel que soit le nom du champ renvoyé. */
export function birthYear(d: Dir): number | null {
  const raw = d.annee_de_naissance ?? d.annee_naissance ?? d.date_de_naissance ?? d.date_naissance;
  const m = String(raw ?? '').match(/(19|20)\d{2}/);
  return m ? Number(m[0]) : null;
}

export type Target = { siren: string; name: string; naf: string | null; sector: string; dept: string | null; city: string | null; staff: string | null; ca: number | null; rn: number | null; fin_year: number | null; age_min: number; n_dir: number };

/** Transforme une entreprise de l'API en cible, ou null si elle ne répond pas au critère. */
export function toTarget(e: Record<string, unknown>, year: number): Target | null {
  if (String(e.nature_juridique ?? '').startsWith('1')) return null; // entreprise individuelle
  if (String(e.etat_administratif ?? 'A') !== 'A') return null;
  const dirs = Array.isArray(e.dirigeants) ? (e.dirigeants as Dir[]) : [];
  const years = dirs.map(birthYear).filter((y): y is number => y != null && y > 1900 && y <= year - 18);
  if (!years.length) return null;
  const ageMin = year - Math.max(...years); // âge du plus jeune dirigeant
  if (ageMin < MIN_AGE || ageMin > 100) return null;
  const siege = (e.siege || {}) as Record<string, unknown>;
  const fin = (e.finances || {}) as Record<string, { ca?: number | null; resultat_net?: number | null }>;
  const fy = Object.keys(fin).map(Number).filter(Boolean).sort((a, b) => b - a)[0];
  const naf = e.activite_principale ? String(e.activite_principale) : null;
  const siren = String(e.siren ?? '');
  const name = String(e.nom_raison_sociale || e.nom_complet || '').trim();
  if (!/^\d{9}$/.test(siren) || !name) return null;
  return {
    siren, name: name.slice(0, 200), naf, sector: sectorFromNaf(naf),
    dept: siege.departement ? String(siege.departement) : null,
    city: siege.libelle_commune ? String(siege.libelle_commune) : null,
    staff: e.tranche_effectif_salarie ? String(e.tranche_effectif_salarie) : null,
    ca: fy ? fin[fy]?.ca ?? null : null, rn: fy ? fin[fy]?.resultat_net ?? null : null, fin_year: fy ?? null,
    age_min: ageMin, n_dir: years.length,
  };
}

let busy = false;
let retryAfter = 0;

async function step(): Promise<void> {
  if (!db || busy || Date.now() < retryAfter) return;
  busy = true;
  try {
    const done = await kvGet('succ_done');
    if (done && Date.now() - Date.parse(done) < REFRESH_DAYS * 86_400_000) return;
    const [di, ti, page] = ((await kvGet('succ_cursor')) || '0:0:1').split(':').map(Number);
    const dept = DEPTS[di];
    if (!dept) {
      await db`delete from succession where updated_at < now() - interval '45 days'`;
      await kvSet('succ_done', new Date().toISOString());
      await kvSet('succ_cursor', '0:0:1');
      return;
    }
    const qs = new URLSearchParams({ departement: dept, tranche_effectif_salarie: TRANCHES[ti], etat_administratif: 'A', per_page: String(PER_PAGE), page: String(page) });
    const res = await fetch(`${API}?${qs}`, { headers: { 'User-Agent': 'SeyderDeal/1.0 (+https://seyder-deal.com)' }, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
    if (res.status === 429) { retryAfter = Date.now() + 60_000; return; }
    if (!res.ok) throw new Error(`Recherche d'entreprises HTTP ${res.status}`);
    const body = (await res.json()) as { results?: Record<string, unknown>[]; total_pages?: number };
    const year = new Date().getFullYear();
    const rows = (body.results || []).map((e) => toTarget(e, year)).filter((x): x is Target => !!x);
    for (const r of rows) {
      await db`
        insert into succession ${db(r)} on conflict (siren) do update set
          name = excluded.name, naf = excluded.naf, sector = excluded.sector, dept = excluded.dept, city = excluded.city, staff = excluded.staff,
          ca = excluded.ca, rn = excluded.rn, fin_year = excluded.fin_year, age_min = excluded.age_min, n_dir = excluded.n_dir, updated_at = now()`;
    }
    const last = page >= Math.min(MAX_PAGE, body.total_pages ?? 1) || !(body.results || []).length;
    const next = !last ? [di, ti, page + 1] : ti + 1 < TRANCHES.length ? [di, ti + 1, 1] : [di + 1, 0, 1];
    await kvSet('succ_cursor', next.join(':'));
  } catch (e) {
    retryAfter = Date.now() + 10 * 60_000;
    console.error('succession', (e as Error).message);
    try { await kvSet('succ_last_error', `${new Date().toISOString()} ${(e as Error).message}`.slice(0, 300)); } catch {}
  } finally {
    busy = false;
  }
}

export function startSuccession(): void {
  const g = globalThis as { __succ?: boolean };
  if (!db || g.__succ || process.env.SUCCESSION === 'off') return;
  g.__succ = true;
  setInterval(() => void step(), EVERY_MS).unref?.();
}

// --- Lecture ---

export type SuccStats = { total: number; withAccounts: number; depts: { k: string; n: number }[]; sectors: { k: string; n: number }[]; progress: string; done: string | null; error: string | null };
const MIN_CELL = 10;
let memo: { at: number; v: SuccStats } | null = null;

/** Statistiques agrégées. Les cases de moins de 10 sociétés ne sont pas renvoyées. */
export async function successionStats(): Promise<SuccStats> {
  if (!db) return { total: 0, withAccounts: 0, depts: [], sectors: [], progress: '', done: null, error: null };
  if (memo && Date.now() - memo.at < 10 * 60_000) return memo.v;
  const [{ total, acc }] = await db<{ total: number; acc: number }[]>`select count(*)::int as total, count(ca)::int as acc from succession`;
  const depts = await db<{ k: string; n: number }[]>`select dept as k, count(*)::int as n from succession where dept is not null group by 1 having count(*) >= ${MIN_CELL} order by 1`;
  const sectors = await db<{ k: string; n: number }[]>`select sector as k, count(*)::int as n from succession group by 1 having count(*) >= ${MIN_CELL} order by 2 desc`;
  const [di] = ((await kvGet('succ_cursor')) || '0').split(':').map(Number);
  const v = { total: Number(total), withAccounts: Number(acc), depts, sectors, progress: `${Math.min(di, DEPTS.length)} / ${DEPTS.length}`, done: await kvGet('succ_done'), error: await kvGet('succ_last_error') };
  memo = { at: Date.now(), v };
  return v;
}

/** Export interne (back-office uniquement) : sociétés, sans aucune donnée de personne. */
export async function successionCsv(dept?: string, sector?: string): Promise<string> {
  if (!db) return '';
  const conds = [db`true`];
  if (dept && /^[0-9A-Z]{2,3}$/.test(dept)) conds.push(db`dept = ${dept}`);
  if (sector && /^[a-z]{2,20}$/.test(sector)) conds.push(db`sector = ${sector}`);
  const where = conds.reduce((a, c) => db!`${a} and ${c}`);
  const rows = await db<Target[]>`select siren, name, naf, sector, dept, city, staff, ca, rn, fin_year, age_min, n_dir from succession where ${where} order by ca desc nulls last limit 20000`;
  const esc = (v: unknown) => (v == null ? '' : /[";\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const head = ['siren', 'societe', 'naf', 'secteur', 'departement', 'ville', 'tranche_effectif', 'chiffre_affaires', 'resultat_net', 'exercice', 'age_plus_jeune_dirigeant', 'nb_dirigeants'];
  return '﻿' + [head.join(';'), ...rows.map((r) => [r.siren, r.name, r.naf, r.sector, r.dept, r.city, r.staff, r.ca, r.rn, r.fin_year, r.age_min, r.n_dir].map(esc).join(';'))].join('\n');
}
