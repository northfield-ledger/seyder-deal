import { nafSearch } from './naf';
import { db } from './store';
import { slugify } from './i18n';
import type { Sector } from './taxonomy';

/**
 * Cessions conclues publiées au BODACC (ventes et cessions de fonds de commerce).
 * Source : API officielle de la DILA, Licence Ouverte 2.0.
 * https://www.data.gouv.fr/dataservices/672cf66ea47b8d4c15d13d5b
 *
 * - Synchronisation des 10 derniers jours toutes les 6 heures.
 * - Reprise de l'historique semaine par semaine, du plus récent vers BODACC_SINCE.
 * - Aucun nom de personne n'est stocké ni affiché : activité, lieu, date, prix et lien vers l'avis officiel.
 */
const API = 'https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/exports/json';
export const BODACC_SINCE = /^\d{4}-\d{2}-\d{2}$/.test(process.env.BODACC_SINCE || '') ? (process.env.BODACC_SINCE as string) : '2024-01-01';
const WINDOW_DAYS = 7;
const SYNC_EVERY_MS = 6 * 3600 * 1000;
const TICK_MS = 45_000;
const MIN_PRICE = 1_000;
const MAX_PRICE = 200_000_000;

export type Sale = {
  id: string;
  pub_date: string;
  dept: string | null;
  dept_name: string | null;
  region: string | null;
  city: string | null;
  postcode: string | null;
  activity: string | null;
  sector: Sector;
  price_eur: number | null;
  siren: string | null;
  url: string | null;
};

// --- Lecture d'un avis ---

function asObj(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const s = v.trim();
  if (!s.startsWith('{') && !s.startsWith('[')) return v;
  try {
    return JSON.parse(s);
  } catch {
    return v;
  }
}

/** Première valeur texte trouvée sous une clé donnée, à n'importe quelle profondeur. */
function deepFind(o: unknown, key: string, depth = 0): string | null {
  if (o == null || depth > 6) return null;
  const v = asObj(o);
  if (Array.isArray(v)) {
    for (const x of v) {
      const r = deepFind(x, key, depth + 1);
      if (r) return r;
    }
    return null;
  }
  if (typeof v === 'object') {
    const rec = v as Record<string, unknown>;
    for (const [k, val] of Object.entries(rec)) {
      if (k.toLowerCase() === key && typeof val === 'string' && val.trim()) return val.trim();
    }
    for (const val of Object.values(rec)) {
      const r = deepFind(val, key, depth + 1);
      if (r) return r;
    }
  }
  return null;
}

const PRICE_RE = /prix[^0-9€]{0,80}?(\d{1,3}(?:[   .]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:EUR|euros?|€)/i;

export function parsePrice(text: string): number | null {
  const m = text.match(PRICE_RE);
  if (!m) return null;
  const n = Number(m[1].replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''));
  return Number.isFinite(n) && n >= MIN_PRICE && n <= MAX_PRICE ? n : null;
}

const SECTOR_RULES: [Sector, RegExp][] = [
  ['health', /pharmac|parapharm|optique|optici|m[ée]dic|dentaire|infirm|kin[ée]si|v[ée]t[ée]rin|laboratoire d'analyses|audioproth|ambulanc/],
  ['hospitality', /restaura|brasserie|pizz|caf[ée]|bar\b|bar[ ,-]|d[ée]bit de boissons|h[ôo]tel|snack|sandwich|cr[êe]perie|salon de th[ée]|traiteur|camping|chambres d'h[ôo]tes|kebab|sushi|friterie|discoth[èe]que/],
  ['food', /boulang|p[âa]tiss|boucher|charcut|poissonn|primeur|[ée]picerie|alimenta|fromager|chocolat|cave [àa] vins?|caviste|glacier|torr[ée]f|confiser|sup[ée]rette|supermarch/],
  ['ecommerce', /e-commerce|vente en ligne|vente [àa] distance|site internet marchand|boutique en ligne/],
  ['tech', /informatique|logiciel|d[ée]veloppement web|h[ée]bergement de sites|t[ée]l[ée]com|[ée]dition de logiciels/],
  ['transport', /taxi|transport|d[ée]m[ée]nag|logisti|messagerie|vtc|auto-[ée]cole|location de v[ée]hicules/],
  ['construction', /b[âa]timent|travaux publics|ma[çc]onn|terrassement|couverture|charpente|plomberie|[ée]lectricit[ée] g[ée]n[ée]rale|pl[âa]trerie|carrelage|peinture en b[âa]timent|menuiserie|chauffag|isolation|construction/],
  ['crafts', /coiff|esth[ée]ti|beaut[ée]|onglerie|barbier|garage|carrosser|m[ée]canique auto|r[ée]paration|cordonn|pressing|blanchisserie|fleurist|serrur|tatou|toilettage|retouche|couture|bijouterie-horlogerie|horloger/],
  ['industry', /fabrication|usinage|industri|imprimerie|m[ée]tallurg|chaudronn|plasturg|production de|fonderie|scierie/],
  ['services', /conseil|nettoyage|s[ée]curit[ée]|agence immobili|immobilier|assuranc|courtage|formation|comptab|communication|publicit[ée]|pompes fun[èe]bres|services [àa] la personne|agence de voyage|photograph|laverie/],
  ['retail', /tabac|presse|pr[êe]t[- ][àa][- ]porter|v[êe]tement|habillement|chaussur|bijout|librair|jouet|meuble|d[ée]coration|cadeaux|maroquin|lingerie|parfumer|articles de sport|cycles|jardinerie|animalerie|quincaill|bricolage|[ée]lectrom[ée]nager|t[ée]l[ée]phonie|commerce|vente|n[ée]goce|magasin|bazar/],
];

export function sectorOf(activity: string | null): Sector {
  const a = (activity || '').toLowerCase();
  if (!a) return 'other';
  for (const [s, re] of SECTOR_RULES) if (re.test(a)) return s;
  return 'other';
}

function str(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s : null;
}

export function toSale(r: Record<string, unknown>): Sale | null {
  const date = str(r.dateparution)?.slice(0, 10);
  const id = str(r.id) || [str(r.publicationavis), str(r.parution), str(r.numeroannonce)].filter(Boolean).join('-');
  if (!id || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  // Tout sauf la liste des personnes : on ne lit ni ne stocke les noms.
  const { listepersonnes: _p, commercant: _c, ...rest } = r;
  void _p;
  void _c;
  const etab = asObj(r.listeetablissements);
  const activity = (deepFind(etab, 'activite') || deepFind(asObj(r.acte), 'activite') || '').replace(/\s+/g, ' ').slice(0, 240) || null;
  const text = [etab, asObj(r.acte), r.divers, rest].map((x) => (typeof x === 'string' ? x : JSON.stringify(x ?? ''))).join(' ');
  const reg = Array.isArray(r.registre) ? r.registre.join(',') : String(r.registre ?? '');
  return {
    id,
    pub_date: date,
    dept: str(r.numerodepartement)?.toUpperCase() ?? null,
    dept_name: str(r.departement_nom_officiel),
    region: str(r.region_nom_officiel),
    city: str(r.ville),
    postcode: str(r.cp),
    activity,
    sector: sectorOf(activity),
    price_eur: parsePrice(text),
    siren: reg.replace(/\s/g, '').match(/\d{9}/)?.[0] ?? null,
    url: str(r.url_complete),
  };
}

// --- Import ---

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000));

async function kvGet(k: string): Promise<string | null> {
  if (!db) return null;
  const rows = await db<{ v: string }[]>`select v from kv where k = ${k}`;
  return rows[0]?.v ?? null;
}

async function kvSet(k: string, v: string): Promise<void> {
  if (!db) return;
  await db`insert into kv (k, v) values (${k}, ${v}) on conflict (k) do update set v = excluded.v, updated_at = now()`;
}

/** Importe les avis de vente parus dans [from, to[. Retourne le nombre d'avis enregistrés. */
async function fetchNotices(famille: string, from: string, to: string): Promise<Record<string, unknown>[]> {
  const where = `familleavis="${famille}" and dateparution>=date'${from}' and dateparution<date'${to}'`;
  const res = await fetch(`${API}?${new URLSearchParams({ where, limit: '-1' })}`, {
    headers: { 'User-Agent': 'SeyderDeal/1.0 (+https://seyder-deal.com)' },
    cache: 'no-store',
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.ok) throw new Error(`BODACC HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('BODACC : réponse inattendue');
  return data as Record<string, unknown>[];
}

export async function importWindow(from: string, to: string): Promise<number> {
  if (!db) return 0;
  const data = await fetchNotices('vente', from, to);
  const byId = new Map<string, Sale>();
  for (const r of data) {
    const s = toSale(r as Record<string, unknown>);
    if (s) byId.set(s.id, s);
  }
  const rows = [...byId.values()];
  for (let i = 0; i < rows.length; i += 500) {
    await db`
      insert into bodacc_sales ${db(rows.slice(i, i + 500))}
      on conflict (id) do update set
        activity = excluded.activity, sector = excluded.sector, price_eur = excluded.price_eur,
        city = excluded.city, postcode = excluded.postcode, url = excluded.url, siren = excluded.siren`;
  }
  cache.clear();
  return rows.length;
}

let busy = false;
let retryAfter = 0;
let turn = 0;

type Job = { key: string; since: () => string; run: (from: string, to: string) => Promise<number> };
const JOBS: Job[] = [
  { key: 'bodacc', since: () => BODACC_SINCE, run: importWindow },
  { key: 'proc', since: () => addDays(iso(new Date()), -PROC_DAYS), run: (f, t) => importProc(f, t) },
];

async function tick(): Promise<void> {
  if (!db || busy || Date.now() < retryAfter) return;
  busy = true;
  let key = '';
  try {
    const today = iso(new Date());
    let done = false;
    // 1. Synchronisation des 10 derniers jours, toutes les 6 heures, pour chaque flux.
    for (const j of JOBS) {
      key = j.key;
      const last = await kvGet(`${j.key}_last_sync`);
      if (!last || Date.now() - Date.parse(last) > SYNC_EVERY_MS) {
        const from = addDays(today, -10);
        const n = await j.run(from, addDays(today, 1));
        await kvSet(`${j.key}_last_sync`, new Date().toISOString());
        await kvSet(`${j.key}_last_sync_count`, String(n));
        if (!(await kvGet(`${j.key}_cursor`))) await kvSet(`${j.key}_cursor`, from);
        done = true;
        break;
      }
    }
    // 2. Sinon, une semaine d'historique pour l'un des flux, à tour de rôle.
    if (!done) {
      for (let i = 0; i < JOBS.length; i++) {
        const j = JOBS[(turn + i) % JOBS.length];
        key = j.key;
        const cursor = await kvGet(`${j.key}_cursor`);
        const since = j.since();
        if (cursor && cursor > since) {
          const prev = addDays(cursor, -WINDOW_DAYS);
          const from = prev < since ? since : prev;
          await j.run(from, cursor);
          await kvSet(`${j.key}_cursor`, from);
          break;
        }
      }
      turn++;
    }
    key = 'enrich';
    await enrichProc(100);
    key = 'alerts';
    await runAlerts();
    await syncEurope();
    await purgePersonal();
    await kvSet('bodacc_last_error', '');
  } catch (e) {
    retryAfter = Date.now() + 15 * 60 * 1000;
    console.error('bodacc', key, (e as Error).message);
    try {
      await kvSet('bodacc_last_error', `${new Date().toISOString()} [${key}] ${(e as Error).message}`.slice(0, 500));
    } catch {}
  } finally {
    busy = false;
  }
}

/** Lance la synchronisation en tâche de fond (une seule fois par processus). */
export function startBodacc(): void {
  const g = globalThis as { __bodacc?: boolean };
  if (!db || g.__bodacc || process.env.BODACC === 'off') return;
  g.__bodacc = true;
  void tick();
  setInterval(() => void tick(), TICK_MS).unref?.();
}

// --- Lecture pour les pages ---

const cache = new Map<string, { at: number; v: unknown }>();
async function cached<T>(key: string, f: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.v as T;
  const v = await f();
  cache.set(key, { at: Date.now(), v });
  return v;
}

export type Stat = { k: string; name?: string | null; n: number; median: number; p25: number; p75: number };
export type Row = { pub_date: string | Date; dept: string | null; dept_name: string | null; city: string | null; activity: string | null; sector: string; price_eur: number; url: string | null };
export type Overview = { total: number; priced: number; first: string | null; last: string | null; sectors: Stat[]; depts: Stat[]; recent: Row[] };

const EMPTY: Overview = { total: 0, priced: 0, first: null, last: null, sectors: [], depts: [], recent: [] };
const num = (rows: Stat[]): Stat[] => rows.map((r) => ({ ...r, n: Number(r.n), median: Number(r.median), p25: Number(r.p25), p75: Number(r.p75) }));
const rowsNum = (rows: Row[]): Row[] => rows.map((r) => ({ ...r, price_eur: Number(r.price_eur) }));

export function deptSlug(code: string, name?: string | null): string {
  return `${code.toLowerCase()}${name ? `-${slugify(name)}` : ''}`;
}
export function deptFromSlug(slug: string): string {
  return slug.split('-')[0].toUpperCase();
}

export function bodaccOverview(): Promise<Overview> {
  if (!db) return Promise.resolve(EMPTY);
  const sql = db;
  return cached('overview', async () => {
    const [tot] = await sql<{ total: number; priced: number; first: string | null; last: string | null }[]>`
      select count(*)::int as total, count(price_eur)::int as priced, min(pub_date)::text as first, max(pub_date)::text as last from bodacc_sales`;
    const dedup = sql`(select distinct on (coalesce(siren, id), price_eur) * from bodacc_sales where price_eur is not null) d`;
    const sectors = await sql<Stat[]>`
      select sector as k, count(*)::int as n,
        percentile_cont(0.5) within group (order by price_eur) as median,
        percentile_cont(0.25) within group (order by price_eur) as p25,
        percentile_cont(0.75) within group (order by price_eur) as p75
      from ${dedup} group by 1 order by n desc`;
    const depts = await sql<Stat[]>`
      select dept as k, max(dept_name) as name, count(*)::int as n,
        percentile_cont(0.5) within group (order by price_eur) as median,
        percentile_cont(0.25) within group (order by price_eur) as p25,
        percentile_cont(0.75) within group (order by price_eur) as p75
      from ${dedup} where dept is not null group by 1 order by dept`;
    const recent = await sql<Row[]>`
      select pub_date::text as pub_date, dept, dept_name, city, activity, sector, price_eur, url
      from bodacc_sales where price_eur is not null and activity is not null order by pub_date desc, id desc limit 30`;
    return { ...tot, sectors: num(sectors), depts: num(depts), recent: rowsNum(recent) };
  });
}

export type DeptView = { code: string; name: string | null; priced: number; median: number | null; last: string | null; sectors: Stat[]; recent: Row[] };

export function bodaccDept(code: string): Promise<DeptView | null> {
  if (!db || !/^[0-9A-Z]{2,3}$/.test(code)) return Promise.resolve(null);
  const sql = db;
  return cached(`dept:${code}`, async () => {
    const dedup = sql`(select distinct on (coalesce(siren, id), price_eur) * from bodacc_sales where price_eur is not null and dept = ${code}) d`;
    const [head] = await sql<{ name: string | null; priced: number; median: number | null; last: string | null }[]>`
      select max(dept_name) as name, count(*)::int as priced, percentile_cont(0.5) within group (order by price_eur) as median, max(pub_date)::text as last from ${dedup}`;
    if (!head || !head.priced) return null;
    const sectors = await sql<Stat[]>`
      select sector as k, count(*)::int as n,
        percentile_cont(0.5) within group (order by price_eur) as median,
        percentile_cont(0.25) within group (order by price_eur) as p25,
        percentile_cont(0.75) within group (order by price_eur) as p75
      from ${dedup} group by 1 order by n desc`;
    const recent = await sql<Row[]>`
      select pub_date::text as pub_date, dept, dept_name, city, activity, sector, price_eur, url
      from bodacc_sales where price_eur is not null and activity is not null and dept = ${code} order by pub_date desc, id desc limit 60`;
    return { code, name: head.name, priced: Number(head.priced), median: head.median == null ? null : Number(head.median), last: head.last, sectors: num(sectors), recent: rowsNum(recent) };
  });
}

export async function bodaccStatus() {
  if (!db) return { enabled: false };
  const [tot] = await db<{ total: number; priced: number; first: string | null; last: string | null; activity: number; dept: number }[]>`
    select count(*)::int as total, count(price_eur)::int as priced, count(activity)::int as activity, count(dept)::int as dept,
      min(pub_date)::text as first, max(pub_date)::text as last from bodacc_sales`;
  const sample = await db`select pub_date::text as pub_date, dept, city, activity, sector, price_eur, url from bodacc_sales order by pub_date desc, id desc limit 3`;
  return {
    enabled: true,
    since: BODACC_SINCE,
    ...tot,
    cursor: await kvGet('bodacc_cursor'),
    lastSync: await kvGet('bodacc_last_sync'),
    lastSyncCount: await kvGet('bodacc_last_sync_count'),
    lastError: await kvGet('bodacc_last_error'),
    proc: (await db<{ total: number; enriched: number; last: string | null }[]>`select count(*)::int as total, count(*) filter (where enriched)::int as enriched, max(pub_date)::text as last from bodacc_proc`)[0],
    procCursor: await kvGet('proc_cursor'),
    europe: await kvGet('eu_last_result'),
    sample,
  };
}

// --- Procédures collectives : entreprises en redressement, sauvegarde ou liquidation ---

/** Durée d'affichage après le jugement d'ouverture. */
export const PROC_DAYS = 180;
const SIRENE_API = 'https://recherche-entreprises.api.gouv.fr/search';

const CLOSE_RE = /cl[ôo]ture|arr[êe]tant|plan de (cession|redressement|sauvegarde|continuation)|extinction|r[ée]solution du plan|fin de la proc/i;
const OPEN_RE = /ouverture|conversion|prononçant|prononcant/i;

export type ProcKind = 'rj' | 'sv' | 'lj' | 'bk' | 'rs';
export function procKind(nature: string): ProcKind | 'close' | null {
  if (CLOSE_RE.test(nature)) return 'close';
  if (!OPEN_RE.test(nature)) return null;
  if (/liquidation/i.test(nature)) return 'lj';
  if (/redressement/i.test(nature)) return 'rj';
  if (/sauvegarde/i.test(nature)) return 'sv';
  return null;
}

/** Vrai si la clé existe quelque part dans l'objet (sert à écarter les personnes physiques). */
function hasKey(o: unknown, key: string, depth = 0): boolean {
  const v = asObj(o);
  if (v == null || typeof v !== 'object' || depth > 6) return false;
  if (Array.isArray(v)) return v.some((x) => hasKey(x, key, depth + 1));
  return Object.entries(v as Record<string, unknown>).some(([k, val]) => k.toLowerCase() === key || hasKey(val, key, depth + 1));
}

type Proc = { siren: string; notice_id: string; pub_date: string; kind: ProcKind; nature: string; name: string; dept: string | null; dept_name: string | null; city: string | null; postcode: string | null; tribunal: string | null; url: string | null };

export function toProc(r: Record<string, unknown>): { proc?: Proc; closed?: { siren: string; date: string } } {
  const date = str(r.dateparution)?.slice(0, 10);
  const reg = Array.isArray(r.registre) ? r.registre.join(',') : String(r.registre ?? '');
  const siren = reg.replace(/\s/g, '').match(/\d{9}/)?.[0];
  if (!date || !siren) return {};
  const j = asObj(r.jugement);
  const nature = [deepFind(j, 'nature'), deepFind(j, 'type'), deepFind(j, 'famille')].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 300);
  const kind = procKind(nature);
  if (kind === 'close') return { closed: { siren, date } };
  if (!kind) return {};
  // Personnes morales uniquement : une dénomination sociale, et aucun prénom dans l'avis.
  const people = asObj(r.listepersonnes);
  const name = deepFind(people, 'denomination');
  if (!name || hasKey(people, 'prenom') || /^pp$/i.test(deepFind(people, 'typepersonne') || '')) return {};
  return {
    proc: {
      siren,
      notice_id: str(r.id) || `${siren}-${date}`,
      pub_date: date,
      kind,
      nature: (deepFind(j, 'nature') || nature).slice(0, 200),
      name: name.replace(/\s+/g, ' ').slice(0, 160),
      dept: str(r.numerodepartement)?.toUpperCase() ?? null,
      dept_name: str(r.departement_nom_officiel),
      city: str(r.ville),
      postcode: str(r.cp),
      tribunal: str(r.tribunal),
      url: str(r.url_complete),
    },
  };
}

export async function importProc(from: string, to: string): Promise<number> {
  if (!db) return 0;
  const data = await fetchNotices('collective', from, to);
  const open = new Map<string, Proc>();
  const closed = new Map<string, string>();
  for (const r of data) {
    const { proc, closed: c } = toProc(r);
    if (c && (closed.get(c.siren) || '') < c.date) closed.set(c.siren, c.date);
    if (proc && (open.get(proc.siren)?.pub_date || '') <= proc.pub_date) open.set(proc.siren, proc);
  }
  const cl = [...closed].map(([siren, closed_date]) => ({ siren, closed_date }));
  for (let i = 0; i < cl.length; i += 1000) {
    await db`insert into bodacc_proc_closed ${db(cl.slice(i, i + 1000))}
      on conflict (siren) do update set closed_date = greatest(bodacc_proc_closed.closed_date, excluded.closed_date)`;
  }
  const rows = [...open.values()];
  for (let i = 0; i < rows.length; i += 500) {
    await db`insert into bodacc_proc ${db(rows.slice(i, i + 500))}
      on conflict (siren) do update set
        notice_id = excluded.notice_id, pub_date = excluded.pub_date, kind = excluded.kind, nature = excluded.nature,
        name = excluded.name, city = excluded.city, postcode = excluded.postcode, tribunal = excluded.tribunal, url = excluded.url
      where excluded.pub_date >= bodacc_proc.pub_date`;
  }
  // Une clôture ou un plan arrêté postérieur retire l'entreprise ; les avis trop anciens sortent aussi.
  await db`delete from bodacc_proc p using bodacc_proc_closed c where p.siren = c.siren and p.pub_date <= c.closed_date`;
  await db`delete from bodacc_proc where country = 'FR' and pub_date < current_date - ${PROC_DAYS}::int`;
  cache.clear();
  return rows.length;
}

/** Secteur à partir du code NAF (deux premiers chiffres). */
export function sectorFromNaf(naf: string | null): Sector {
  const n = parseInt((naf || '').slice(0, 2), 10);
  if (!Number.isFinite(n)) return 'other';
  if ((naf || '').replace('.', '').startsWith('4791')) return 'ecommerce';
  if (n >= 10 && n <= 12) return 'food';
  if (n >= 13 && n <= 39) return 'industry';
  if (n >= 41 && n <= 43) return 'construction';
  if (n === 45) return 'crafts';
  if (n === 46 || n === 47) return 'retail';
  if (n >= 49 && n <= 53) return 'transport';
  if (n === 55 || n === 56) return 'hospitality';
  if (n >= 61 && n <= 63) return 'tech';
  if (n >= 86 && n <= 88) return 'health';
  if (n === 95 || n === 96) return 'crafts';
  if ((n >= 58 && n <= 60) || (n >= 64 && n <= 85)) return 'services';
  return 'other';
}

export type Fin = { y: number; ca: number | null; rn: number | null };

/** Comptes publiés renvoyés par l'API Recherche d'entreprises : { "2024": { ca, resultat_net } }. Trois derniers exercices. */
export function parseFin(v: unknown): Fin[] {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return [];
  const out: Fin[] = [];
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!/^(19|20)\d{2}$/.test(k) || !val || typeof val !== 'object') continue;
    const o = val as Record<string, unknown>;
    const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null);
    const ca = n(o.ca);
    const rn = n(o.resultat_net);
    if (ca != null || rn != null) out.push({ y: Number(k), ca, rn });
  }
  return out.sort((x, y) => y.y - x.y).slice(0, 3);
}

/** Complète secteur, effectif et comptes publiés par l'API Recherche d'entreprises (État, données Sirene et Inpi) et écarte les entreprises individuelles. */
export async function enrichProc(max: number): Promise<number> {
  if (!db) return 0;
  const todo = await db<{ siren: string }[]>`select siren from bodacc_proc where v < 2 and country = 'FR' order by pub_date desc limit ${max}`;
  let n = 0;
  for (const { siren } of todo) {
    const res = await fetch(`${SIRENE_API}?${new URLSearchParams({ q: siren, per_page: '1' })}`, {
      headers: { 'User-Agent': 'SeyderDeal/1.0 (+https://seyder-deal.com)' },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 429) break;
    if (!res.ok) throw new Error(`Recherche d'entreprises HTTP ${res.status}`);
    const body = (await res.json()) as { results?: Record<string, unknown>[] };
    const e = (body.results || []).find((x) => String(x.siren) === siren);
    if (!e) {
      await db`update bodacc_proc set enriched = true, v = 2 where siren = ${siren}`;
    } else if (String(e.nature_juridique ?? '').startsWith('1')) {
      await db`delete from bodacc_proc where siren = ${siren}`; // entreprise individuelle : jamais affichée
    } else {
      const naf = str(e.activite_principale);
      const fin = parseFin(e.finances);
      await db`update bodacc_proc set enriched = true, v = 2, naf = ${naf}, sector = ${sectorFromNaf(naf)}, staff = ${str(e.tranche_effectif_salarie)}, fin = ${fin.length ? db.json(fin as never) : null} where siren = ${siren}`;
    }
    n++;
    await new Promise((r) => setTimeout(r, 160));
  }
  if (n) cache.clear();
  return n;
}

export type ProcRow = { siren: string; pub_date: string | null; kind: ProcKind; nature: string | null; name: string; dept: string | null; dept_name: string | null; city: string | null; tribunal: string | null; sector: string; naf: string | null; staff: string | null; url: string | null; fin: Fin[] | null; country: string };
export type ProcOverview = { total: number; byKind: Record<string, number>; byCountry: Record<string, number>; depts: { k: string; name: string | null; n: number }[]; recent: ProcRow[]; last: string | null };

// Une fiche n'est affichée qu'après vérification au registre (personne morale confirmée).
export function procOverview(): Promise<ProcOverview> {
  if (!db) return Promise.resolve({ total: 0, byKind: {}, byCountry: {}, depts: [], recent: [], last: null });
  const sql = db;
  return cached('proc', async () => {
    const kinds = await sql<{ kind: string; n: number }[]>`select kind, count(*)::int as n from bodacc_proc where enriched group by 1`;
    const depts = await sql<{ k: string; name: string | null; n: number }[]>`select dept as k, max(dept_name) as name, count(*)::int as n from bodacc_proc where enriched and country = 'FR' and dept is not null group by 1 order by dept`;
    const recent = await sql<ProcRow[]>`
      select siren, pub_date::text as pub_date, kind, nature, name, dept, dept_name, city, tribunal, sector, naf, staff, url, fin, country
      from bodacc_proc where enriched and kind in ('rj', 'sv') order by (staff in ('11','12','21','22','31','32','41','42','51','52','53')) desc, pub_date desc nulls last limit 60`;
    const [l] = await sql<{ last: string | null }[]>`select max(pub_date)::text as last from bodacc_proc where enriched`;
    const byKind: Record<string, number> = {};
    for (const k of kinds) byKind[k.kind] = Number(k.n);
    const countries = await sql<{ country: string; n: number }[]>`select country, count(*)::int as n from bodacc_proc where enriched group by 1`;
    const byCountry: Record<string, number> = {};
    for (const c of countries) byCountry[c.country] = Number(c.n);
    return { total: Object.values(byKind).reduce((a, b) => a + b, 0), byKind, byCountry, depts: depts.map((d) => ({ ...d, n: Number(d.n) })), recent, last: l?.last ?? null };
  });
}

export function procDept(code: string): Promise<{ code: string; name: string | null; rows: ProcRow[] } | null> {
  if (!db || !/^[0-9A-Z]{2,3}$/.test(code)) return Promise.resolve(null);
  const sql = db;
  return cached(`procdept:${code}`, async () => {
    const rows = await sql<ProcRow[]>`
      select siren, pub_date::text as pub_date, kind, nature, name, dept, dept_name, city, tribunal, sector, naf, staff, url, fin, country
      from bodacc_proc where enriched and country = 'FR' and dept = ${code} order by (kind = 'lj'), pub_date desc limit 300`;
    return rows.length ? { code, name: rows[0].dept_name, rows } : null;
  });
}

// --- Recherche filtrée ---

export const STAFF_10 = ['11', '12', '21', '22', '31', '32', '41', '42', '51', '52', '53'];
export const STAFF_50 = ['21', '22', '31', '32', '41', '42', '51', '52', '53'];
export type ProcFilters = { country?: string; sector?: string; dept?: string; kind?: string; staff?: string; withAccounts?: boolean; page?: number; q?: string };
export const PROC_PAGE = 50;

export async function procSearch(f: ProcFilters): Promise<{ rows: ProcRow[]; total: number }> {
  if (!db) return { rows: [], total: 0 };
  const conds = [db`enriched`];
  if (f.country && /^[A-Z]{2}$/.test(f.country)) conds.push(db`country = ${f.country}`);
  if (f.sector) conds.push(db`sector = ${f.sector}`);
  if (f.dept && /^[0-9A-Z]{2,3}$/.test(f.dept)) conds.push(db`dept = ${f.dept}`);
  if (f.kind === 'rj' || f.kind === 'sv' || f.kind === 'lj' || f.kind === 'bk' || f.kind === 'rs') conds.push(db`kind = ${f.kind}`);
  if (f.staff === '10') conds.push(db`staff in ${db(STAFF_10)}`);
  if (f.staff === '50') conds.push(db`staff in ${db(STAFF_50)}`);
  if (f.withAccounts) conds.push(db`fin is not null`);
  const q = (f.q || '').trim().slice(0, 60);
  if (q.length >= 2) {
    const like = `%${q.replace(/[%_\\]/g, '')}%`;
    const codes = nafSearch(q);
    conds.push(codes.length ? db`(name ilike ${like} or city ilike ${like} or replace(coalesce(naf, ''), '.', '') in ${db(codes)})` : db`(name ilike ${like} or city ilike ${like})`);
  }
  const where = conds.reduce((a, c) => db!`${a} and ${c}`);
  const offset = Math.max(0, (f.page ?? 1) - 1) * PROC_PAGE;
  const rows = await db<ProcRow[]>`
    select siren, pub_date::text as pub_date, kind, nature, name, dept, dept_name, city, tribunal, sector, naf, staff, url, fin, country
    from bodacc_proc where ${where}
    order by (kind in ('lj', 'bk')), (country <> 'FR'), coalesce(staff in ${db(STAFF_10)}, false) desc, pub_date desc nulls last, siren limit ${PROC_PAGE} offset ${offset}`;
  const [{ n }] = await db<{ n: number }[]>`select count(*)::int as n from bodacc_proc where ${where}`;
  return { rows, total: Number(n) };
}

// --- Alertes e-mail par secteur et département ---

export async function createAlert(email: string, sector: string | null, dept: string | null, locale: string, token: string): Promise<string> {
  if (!db) return token;
  const rows = await db<{ token: string }[]>`
    insert into proc_alerts (email, sector, dept, locale, token) values (${email}, ${sector}, ${dept}, ${locale}, ${token})
    on conflict (email, coalesce(sector, ''), coalesce(dept, '')) do update set locale = excluded.locale
    returning token`;
  return rows[0]?.token || token;
}

export async function confirmAlert(token: string): Promise<string | null> {
  if (!db) return null;
  const rows = await db<{ locale: string }[]>`update proc_alerts set confirmed = true, last_sent = now() where token = ${token} returning locale`;
  return rows[0]?.locale ?? null;
}

export async function removeAlert(token: string): Promise<string | null> {
  if (!db) return null;
  const rows = await db<{ locale: string }[]>`delete from proc_alerts where token = ${token} returning locale`;
  return rows[0]?.locale ?? null;
}

/** Une fois par jour : envoie à chaque abonné confirmé les sociétés entrées depuis son dernier envoi. */
export async function runAlerts(): Promise<number> {
  if (!db || !process.env.RESEND_API_KEY) return 0;
  const today = iso(new Date());
  if ((await kvGet('alerts_last_run')) === today || new Date().getUTCHours() < 6) return 0;
  await kvSet('alerts_last_run', today);
  const { sendMail } = await import('./mail');
  const { alertDigest } = await import('./dict5');
  const subs = await db<{ id: number; email: string; sector: string | null; dept: string | null; locale: string; token: string; last_sent: Date }[]>`
    select id, email, sector, dept, locale, token, last_sent from proc_alerts where confirmed order by id limit 5000`;
  let sent = 0;
  for (const s of subs) {
    const rows = await db<ProcRow[]>`
      select siren, pub_date::text as pub_date, kind, nature, name, dept, dept_name, city, tribunal, sector, naf, staff, url, fin, country
      from bodacc_proc
      where enriched and country = 'FR' and created_at > ${s.last_sent} and pub_date >= current_date - 14
        and (${s.sector}::text is null or sector = ${s.sector}) and (${s.dept}::text is null or dept = ${s.dept})
      order by (kind = 'lj'), pub_date desc limit 40`;
    if (!rows.length) continue;
    const m = alertDigest(s.locale, rows, s.token);
    await sendMail(s.email, m.subject, m.text);
    await db`update proc_alerts set last_sent = now() where id = ${s.id}`;
    sent++;
  }
  return sent;
}

// --- Autres pays de l'UE : registres officiels en données ouvertes ---
// Lettonie : registre d'insolvabilité (Uzņēmumu reģistrs), CC0, CSV quotidien.
// Estonie : registre du commerce (RIK), CC BY 4.0, fichier quotidien des sociétés avec leur statut.

const LV_CSV = 'https://data.gov.lv/dati/dataset/bb54838d-9365-4f76-8513-804f4efa8ab6/resource/8065ad80-1a4d-4afb-b1d1-d93b9a62b1cc/download/insolvency_legal_person_proceeding.csv';
const LV_PAGE = 'https://maksatnespeja.ur.gov.lv/insolvency/journal/lv';
const EE_ZIP = 'https://avaandmed.ariregister.rik.ee/sites/default/files/avaandmed/ettevotja_rekvisiidid__lihtandmed.csv.zip';
const LV_MAX_AGE_DAYS = 730;

type EuRow = { siren: string; notice_id: string; pub_date: string | null; kind: ProcKind; nature: string; name: string; city: string | null; tribunal: string | null; url: string | null; country: string; enriched: boolean; v: number };

/** Découpe une ligne CSV (séparateur donné, guillemets doublés). */
export function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') q = true;
    else if (ch === sep) { out.push(cell); cell = ''; }
    else cell += ch;
  }
  out.push(cell);
  return out;
}

export function parseLatvia(text: string, today: string): EuRow[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const head = splitCsvLine(lines[0] || '', ';').map((h) => h.trim().toLowerCase());
  const col = (n: string) => head.indexOf(n);
  const [iId, iName, iReg, iAddr, iStart, iEnd, iForm, iCourt] = ['proceeding_id', 'debtor_name', 'debtor_registration_number', 'debtor_address', 'proceeding_started_on', 'proceeding_ended_on', 'proceeding_form', 'court_name'].map(col);
  if (iName < 0 || iReg < 0 || iStart < 0 || iEnd < 0) throw new Error(`Lettonie : colonnes inattendues (${head.slice(0, 8).join(',')})`);
  const min = addDays(today, -LV_MAX_AGE_DAYS);
  const out = new Map<string, EuRow>();
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const c = splitCsvLine(line, ';');
    const reg = (c[iReg] || '').trim();
    const start = (c[iStart] || '').trim().slice(0, 10);
    const name = (c[iName] || '').trim();
    // Procédures en cours uniquement : pas de date de fin, ouvertes depuis moins de deux ans.
    if (!/^\d{6,12}$/.test(reg) || !name || (c[iEnd] || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(start) || start < min) continue;
    const form = (c[iForm] || '').trim().toUpperCase();
    out.set(reg, {
      siren: `LV:${reg}`,
      notice_id: (c[iId] || '').trim() || reg,
      pub_date: start,
      kind: form === 'LEGAL_PROTECTION' ? 'rs' : 'bk',
      nature: form,
      name: name.slice(0, 160),
      city: (c[iAddr] || '').trim().slice(0, 120) || null,
      tribunal: iCourt >= 0 ? (c[iCourt] || '').trim().slice(0, 120) || null : null,
      url: LV_PAGE,
      country: 'LV',
      enriched: true,
      v: 2,
    });
  }
  return [...out.values()];
}

/** Extrait le premier fichier d'une archive ZIP (méthodes stored et deflate). */
export async function unzipFirst(buf: Buffer): Promise<Buffer> {
  const { inflateRawSync } = await import('node:zlib');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIP illisible');
  const cd = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cd) !== 0x02014b50) throw new Error('ZIP : répertoire central absent');
  const method = buf.readUInt16LE(cd + 10);
  const size = buf.readUInt32LE(cd + 20);
  const local = buf.readUInt32LE(cd + 42);
  if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error('ZIP : en-tête local absent');
  const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
  const data = buf.subarray(start, start + size);
  if (method === 0) return data;
  if (method === 8) return inflateRawSync(data);
  throw new Error(`ZIP : méthode ${method} non gérée`);
}

export function parseEstonia(csv: Buffer): EuRow[] {
  const nl = csv.indexOf(10);
  const headLine = csv.subarray(0, nl < 0 ? csv.length : nl).toString('utf8').replace(/^\uFEFF/, '').replace(/\r$/, '');
  const sep = headLine.split(';').length >= headLine.split(',').length ? ';' : ',';
  const head = splitCsvLine(headLine, sep).map((h) => h.trim().toLowerCase());
  const find = (...names: string[]) => head.findIndex((h) => names.some((n) => h === n)) ;
  const iName = find('nimi');
  const iCode = find('ariregistri_kood');
  const iStatus = find('ettevotja_staatus');
  const iStatusTxt = find('ettevotja_staatus_tekstina');
  const iAddr = head.findIndex((h) => h === 'asukoht_ettevotja_aadressis' || h === 'asukoha_ehak_tekstina');
  const iLink = find('teabesysteemi_link');
  const iForm = head.findIndex((h) => h.includes('oiguslik_vorm') && !h.includes('alaliik'));
  if (iName < 0 || iCode < 0 || (iStatus < 0 && iStatusTxt < 0)) throw new Error(`Estonie : colonnes inattendues (${head.slice(0, 8).join(',')})`);
  const out: EuRow[] = [];
  let pos = nl + 1;
  while (pos > 0 && pos < csv.length) {
    let end = csv.indexOf(10, pos);
    if (end < 0) end = csv.length;
    const line = csv.subarray(pos, end).toString('utf8').replace(/\r$/, '');
    pos = end + 1;
    // Tri rapide avant découpage : seules les lignes mentionnant la faillite nous intéressent.
    if (!/pankrot/i.test(line) && !new RegExp(`\\${sep}N\\${sep}`).test(line)) continue;
    const c = splitCsvLine(line, sep);
    const code = (c[iCode] || '').trim();
    const name = (c[iName] || '').trim();
    const st = iStatus >= 0 ? (c[iStatus] || '').trim().toUpperCase() : '';
    const txt = iStatusTxt >= 0 ? (c[iStatusTxt] || '').trim() : '';
    if (!/^\d{8}$/.test(code) || !name || !(st === 'N' || /pankrot/i.test(txt))) continue;
    // RGPD : uniquement des personnes morales. Les entrepreneurs individuels (FIE) portent le nom d'une personne.
    const form = iForm >= 0 ? (c[iForm] || '').trim() : '';
    if (/f[üu][üu]silisest isikust|^FIE$/i.test(form) || /\bFIE\b/.test(name)) continue;
    if (iForm < 0 && !/\b(OÜ|AS|TÜ|UÜ|MTÜ|SA|osaühing|aktsiaselts|ühistu|ühing)\b/i.test(name)) continue;
    const link = iLink >= 0 ? (c[iLink] || '').trim() : '';
    out.push({
      siren: `EE:${code}`,
      notice_id: code,
      pub_date: null, // le fichier ne donne pas la date du jugement
      kind: 'bk',
      nature: txt || 'Pankrotis',
      name: name.slice(0, 160),
      city: iAddr >= 0 ? (c[iAddr] || '').trim().slice(0, 120) || null : null,
      tribunal: null,
      url: /^https:\/\//.test(link) ? link : `https://ariregister.rik.ee/est/company/${code}`,
      country: 'EE',
      enriched: true,
      v: 2,
    });
  }
  return out;
}

// --- Royaume-Uni : The Gazette (journal officiel), Open Government Licence v3.0 ---
// Avis d'insolvabilité de sociétés (catégorie 24). Format vérifié le 29/11/2026 sur /insolvency/notice/data.json.
// 2410 : nomination d'administrateurs (l'activité peut être cédée) ; 2452 : liquidation prononcée par le tribunal ;
// 2441 et 2443 : liquidation volontaire des créanciers. Les liquidations de sociétés solvables (243x) sont écartées.
const UK_FEED = 'https://www.thegazette.co.uk/insolvency/notice/data.json';
const UK_KINDS: Record<string, ProcKind> = { '2410': 'rj', '2452': 'lj', '2441': 'lj', '2443': 'lj' };
const UK_DAYS = 180;

export function parseGazette(body: unknown): EuRow[] {
  const entries = ((body as { entry?: unknown })?.entry || []) as Record<string, unknown>[];
  const out: EuRow[] = [];
  for (const e of Array.isArray(entries) ? entries : []) {
    const kind = UK_KINDS[String(e['f:notice-code'] ?? '')];
    const name = String(e.title ?? '').trim();
    const num = String(e.content ?? '').match(/Company Number:?\s*([A-Z0-9]{6,8})\b/i)?.[1]?.toUpperCase();
    const id = String(e.id ?? '').match(/(\d+)\s*$/)?.[1];
    const date = String(e.published ?? '').slice(0, 10);
    if (!kind || !name || !num || !id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    out.push({
      siren: `GB:${num}`, notice_id: id, pub_date: date, kind,
      nature: String((e.category as { '@term'?: string })?.['@term'] ?? '').slice(0, 120),
      name: name.slice(0, 160), city: null, tribunal: null,
      url: `https://www.thegazette.co.uk/notice/${id}`, country: 'GB', enriched: true, v: 2,
    });
  }
  return out;
}

/** Importe les avis récents (3 jours en régime courant, 90 jours au premier passage) sans effacer l'existant. */
async function syncUk(today: string): Promise<number> {
  if (!db) return 0;
  const first = !(await kvGet('uk_seeded'));
  const from = addDays(today, first ? -90 : -3);
  let n = 0;
  for (let page = 1; page <= (first ? 250 : 15); page++) {
    const qs = new URLSearchParams({ categorycode: '24', 'results-page-size': '100', 'results-page': String(page), 'start-publish-date': from });
    const res = await fetch(`${UK_FEED}?${qs}`, { headers: { ...UA, Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { entry?: unknown[] };
    if (!body.entry?.length) break;
    const rows = parseGazette(body);
    // Une administration (reprise possible) n'est jamais écrasée par un avis de liquidation plus ancien.
    for (const r of rows) {
      await db`
        insert into bodacc_proc ${db(r)} on conflict (siren) do update set
          notice_id = excluded.notice_id, pub_date = excluded.pub_date, kind = excluded.kind, nature = excluded.nature, name = excluded.name, url = excluded.url
        where bodacc_proc.pub_date is null or excluded.pub_date >= bodacc_proc.pub_date`;
    }
    n += rows.length;
    if (body.entry.length < 100) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  await db`delete from bodacc_proc where country = 'GB' and pub_date < current_date - ${UK_DAYS}::int`;
  await kvSet('uk_seeded', today);
  cache.clear();
  return n;
}

async function replaceCountry(country: string, rows: EuRow[]): Promise<void> {
  if (!db) return;
  await db.begin(async (tx) => {
    await tx`delete from bodacc_proc where country = ${country}`;
    for (let i = 0; i < rows.length; i += 500) await tx`insert into bodacc_proc ${tx(rows.slice(i, i + 500))} on conflict (siren) do nothing`;
  });
  cache.clear();
}

const UA = { 'User-Agent': 'SeyderDeal/1.0 (+https://seyder-deal.com)' };

/** Une fois par jour : recharge les pays en données ouvertes. Une erreur sur un pays n'arrête pas les autres. */
export async function syncEurope(): Promise<void> {
  if (!db) return;
  const today = iso(new Date());
  if ((await kvGet('eu_last_run')) === today) return;
  await kvSet('eu_last_run', today);
  const result: Record<string, string> = {};
  try {
    const res = await fetch(LV_CSV, { headers: UA, cache: 'no-store', signal: AbortSignal.timeout(120_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = parseLatvia(await res.text(), today);
    if (rows.length) await replaceCountry('LV', rows);
    result.LV = String(rows.length);
  } catch (e) {
    result.LV = `erreur : ${(e as Error).message}`.slice(0, 160);
  }
  try {
    const res = await fetch(EE_ZIP, { headers: UA, cache: 'no-store', signal: AbortSignal.timeout(300_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = parseEstonia(await unzipFirst(Buffer.from(await res.arrayBuffer())));
    if (rows.length) await replaceCountry('EE', rows);
    result.EE = String(rows.length);
  } catch (e) {
    result.EE = `erreur : ${(e as Error).message}`.slice(0, 160);
  }
  try {
    result.GB = String(await syncUk(today));
  } catch (e) {
    result.GB = `erreur : ${(e as Error).message}`.slice(0, 160);
  }
  await kvSet('eu_last_result', `${today} ${JSON.stringify(result)}`);
}

// --- RGPD : retrait à la demande et durées de conservation ---

/** Retire une société des listes et empêche sa réimportation. */
export async function optOut(id: string): Promise<boolean> {
  if (!db) return false;
  const siren = id.trim().toUpperCase().replace(/\s/g, '');
  if (!/^(\d{9}|[A-Z]{2}:[A-Z0-9]{4,20})$/.test(siren)) return false;
  await db`insert into proc_optout (siren) values (${siren}) on conflict do nothing`;
  await db`delete from bodacc_proc where siren = ${siren}`;
  return true;
}

/** Une fois par jour : applique les retraits et supprime les données personnelles arrivées au terme de leur conservation. */
export async function purgePersonal(): Promise<void> {
  if (!db) return;
  const last = await kvGet('purge_last');
  if (last && Date.now() - Date.parse(last) < 20 * 3600 * 1000) return;
  await db`delete from bodacc_proc where siren in (select siren from proc_optout)`;
  await db`delete from proc_alerts where not confirmed and created_at < now() - interval '30 days'`;
  await db`delete from inquiries where created_at < now() - interval '3 years'`;
  await db`delete from leads where created_at < now() - interval '3 years'`.catch(() => null); // table créée au premier contact
  await db`update listings set contact_name = null, contact_email = null where status in ('rejected', 'sold') and created_at < now() - interval '3 years'`;
  await kvSet('purge_last', new Date().toISOString());
}
