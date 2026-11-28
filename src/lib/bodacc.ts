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
export async function importWindow(from: string, to: string): Promise<number> {
  if (!db) return 0;
  const where = `familleavis="vente" and dateparution>=date'${from}' and dateparution<date'${to}'`;
  const res = await fetch(`${API}?${new URLSearchParams({ where, limit: '-1' })}`, {
    headers: { 'User-Agent': 'SeyderDeal/1.0 (+https://seyder-deal.com)' },
    cache: 'no-store',
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.ok) throw new Error(`BODACC HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error('BODACC : réponse inattendue');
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

async function tick(): Promise<void> {
  if (!db || busy || Date.now() < retryAfter) return;
  busy = true;
  try {
    const today = iso(new Date());
    const last = await kvGet('bodacc_last_sync');
    if (!last || Date.now() - Date.parse(last) > SYNC_EVERY_MS) {
      const from = addDays(today, -10);
      const n = await importWindow(from, addDays(today, 1));
      await kvSet('bodacc_last_sync', new Date().toISOString());
      await kvSet('bodacc_last_sync_count', String(n));
      if (!(await kvGet('bodacc_cursor'))) await kvSet('bodacc_cursor', from);
    } else {
      const cursor = await kvGet('bodacc_cursor');
      if (cursor && cursor > BODACC_SINCE) {
        const prev = addDays(cursor, -WINDOW_DAYS);
        const from = prev < BODACC_SINCE ? BODACC_SINCE : prev;
        await importWindow(from, cursor);
        await kvSet('bodacc_cursor', from);
      }
    }
    await kvSet('bodacc_last_error', '');
  } catch (e) {
    retryAfter = Date.now() + 15 * 60 * 1000;
    console.error('bodacc', (e as Error).message);
    try {
      await kvSet('bodacc_last_error', `${new Date().toISOString()} ${(e as Error).message}`.slice(0, 500));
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
    sample,
  };
}
