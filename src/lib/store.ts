import postgres from 'postgres';
import { slugify } from './i18n';
import { DEMO_LISTINGS } from './demo';

export const MAX_PRICE_EUR = 5_000_000;

export type Listing = {
  id: number;
  slug: string;
  origin: 'direct' | 'partner';
  source_id: string | null;
  external_id: string | null;
  source_url: string | null;
  title: string;
  summary: string;
  description: string | null;
  lang: string;
  country: string;
  region: string | null;
  sector: string;
  price_eur: number | null;
  revenue_eur: number | null;
  ebitda_eur: number | null;
  employees: number | null;
  founded: number | null;
  reason: string | null;
  kind?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  status: 'pending' | 'published' | 'rejected' | 'sold';
  created_at: string | Date;
};

export type Filters = { q?: string; country?: string; sector?: string; kind?: string; maxPrice?: number; limit?: number; offset?: number };

const url = process.env.DATABASE_URL;
const sql = url ? postgres(url, { max: 5, prepare: false, ssl: process.env.DATABASE_SSL === 'disable' || /localhost|127\.0\.0\.1/.test(url) ? false : 'require' }) : null;

/** Connexion partagée (null en mode démo). */
export const db = sql;

/** Sans base de données, le site affiche des exemples fictifs et n'enregistre rien. */
export const DEMO_MODE = !sql;
/** NOINDEX=1 : site réel mais non indexable (avant bascule sur le domaine définitif). */
export const NO_INDEX = DEMO_MODE || process.env.NOINDEX === '1';

// Colonnes publiques : contact_name / contact_email ne sortent jamais vers les pages.
const PUBLIC = [
  'id', 'slug', 'origin', 'source_id', 'external_id', 'source_url', 'title', 'summary', 'description', 'lang',
  'country', 'region', 'sector', 'price_eur', 'revenue_eur', 'ebitda_eur', 'employees', 'founded', 'reason',
  'kind', 'status', 'created_at',
];

function demoFilter(f: Filters): Listing[] {
  const q = f.q?.toLowerCase();
  return DEMO_LISTINGS.filter(
    (l) =>
      (!f.country || l.country === f.country) &&
      (!f.sector || l.sector === f.sector) &&
      (!f.kind || (l.kind || 'sale') === f.kind) &&
      (!f.maxPrice || (l.price_eur != null && l.price_eur <= f.maxPrice)) &&
      (!q || `${l.title} ${l.summary} ${l.region}`.toLowerCase().includes(q)),
  );
}

export async function searchListings(f: Filters = {}): Promise<{ items: Listing[]; total: number }> {
  const limit = Math.min(f.limit ?? 24, 100);
  const offset = f.offset ?? 0;
  if (!sql) {
    const all = demoFilter(f);
    return { items: all.slice(offset, offset + limit), total: all.length };
  }
  const conds = [sql`status = 'published'`];
  if (f.country) conds.push(sql`country = ${f.country}`);
  if (f.sector) conds.push(sql`sector = ${f.sector}`);
  if (f.kind) conds.push(sql`kind = ${f.kind}`);
  if (f.maxPrice) conds.push(sql`price_eur <= ${f.maxPrice}`);
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, '')}%`;
    conds.push(sql`(title ilike ${like} or summary ilike ${like} or region ilike ${like})`);
  }
  const where = conds.reduce((a, b) => sql`${a} and ${b}`);
  const items = await sql<Listing[]>`
    select ${sql(PUBLIC)} from listings where ${where}
    order by created_at desc limit ${limit} offset ${offset}`;
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from listings where ${where}`;
  return { items, total: count };
}

export async function getListing(slug: string): Promise<Listing | null> {
  if (!sql) return DEMO_LISTINGS.find((l) => l.slug === slug) || null;
  const rows = await sql<Listing[]>`select ${sql(PUBLIC)} from listings where slug = ${slug} and status = 'published'`;
  return rows[0] || null;
}

/** Nombre d'annonces publiées par pays et par secteur (pages d'index, sitemap, noindex des pages vides). */
export async function facetCounts(): Promise<{ countries: Record<string, number>; sectors: Record<string, number> }> {
  const countries: Record<string, number> = {};
  const sectors: Record<string, number> = {};
  if (!sql) {
    for (const l of DEMO_LISTINGS) {
      countries[l.country] = (countries[l.country] || 0) + 1;
      sectors[l.sector] = (sectors[l.sector] || 0) + 1;
    }
    return { countries, sectors };
  }
  const c = await sql<{ k: string; n: number }[]>`select country as k, count(*)::int as n from listings where status = 'published' group by 1`;
  const s = await sql<{ k: string; n: number }[]>`select sector as k, count(*)::int as n from listings where status = 'published' group by 1`;
  for (const r of c) countries[r.k.trim()] = r.n;
  for (const r of s) sectors[r.k] = r.n;
  return { countries, sectors };
}

export type NewListing = {
  title: string;
  summary: string;
  description: string;
  lang: string;
  country: string;
  region: string | null;
  sector: string;
  price_eur: number | null;
  revenue_eur: number | null;
  ebitda_eur: number | null;
  employees: number | null;
  founded: number | null;
  reason: string | null;
  kind?: string;
  user_id?: number | null;
  contact_name: string;
  contact_email: string;
};

function makeSlug(title: string): string {
  return `${slugify(title).slice(0, 70)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Dépôt en masse (courtiers, cabinets) : annonces en attente de relecture, jamais publiées directement. */
export async function createBulkListings(items: (NewListing & { source_url: string | null })[]): Promise<number> {
  if (!sql || !items.length) return 0;
  const rows = items.map((l) => ({ ...l, slug: makeSlug(l.title), origin: 'direct', status: 'pending' }));
  for (let i = 0; i < rows.length; i += 200) await sql`insert into listings ${sql(rows.slice(i, i + 200))}`;
  return rows.length;
}

/** Publie ou refuse d'un coup toutes les annonces en attente d'un même déposant. */
export async function setStatusByContact(email: string, status: 'published' | 'rejected'): Promise<void> {
  if (!sql) return;
  await sql`update listings set status = ${status}, updated_at = now() where status = 'pending' and contact_email = ${email}`;
}

export async function createDirectListing(l: NewListing): Promise<void> {
  if (!sql) return;
  await sql`insert into listings ${sql({ ...l, slug: makeSlug(l.title), origin: 'direct', status: 'pending' })}`;
}

export type PartnerItem = {
  externalId: string;
  url: string;
  title: string;
  summary?: string;
  lang: string;
  country: string;
  region?: string;
  sector: string;
  priceEur?: number | null;
};

/** Annonces d'un partenaire sous accord : extrait court + lien sortant uniquement. */
export async function upsertPartnerListings(sourceId: string, items: PartnerItem[]): Promise<number> {
  if (!sql) return 0;
  let n = 0;
  for (const it of items) {
    const row = {
      slug: makeSlug(it.title),
      origin: 'partner',
      source_id: sourceId,
      external_id: String(it.externalId),
      source_url: it.url,
      title: it.title.slice(0, 160),
      summary: (it.summary || '').slice(0, 300),
      lang: it.lang,
      country: it.country,
      region: it.region || null,
      sector: it.sector,
      price_eur: it.priceEur ?? null,
      status: 'published',
    };
    await sql`
      insert into listings ${sql(row)}
      on conflict (source_id, external_id) do update set
        title = excluded.title, summary = excluded.summary, source_url = excluded.source_url,
        price_eur = excluded.price_eur, region = excluded.region, updated_at = now()`;
    n++;
  }
  return n;
}

export async function createInquiry(listingId: number, name: string, email: string, message: string): Promise<string | null> {
  if (!sql) return null;
  await sql`insert into inquiries ${sql({ listing_id: listingId, name, email, message })}`;
  const rows = await sql<{ contact_email: string | null }[]>`select contact_email from listings where id = ${listingId}`;
  return rows[0]?.contact_email || null;
}

// --- Modération ---

export async function pendingListings(): Promise<Listing[]> {
  if (!sql) return [];
  return sql<Listing[]>`select * from listings where status = 'pending' order by created_at asc limit 1000`;
}

export async function setStatus(id: number, status: 'published' | 'rejected' | 'sold'): Promise<void> {
  if (!sql) return;
  await sql`update listings set status = ${status}, updated_at = now() where id = ${id}`;
}

export async function allPublishedSlugs(): Promise<{ slug: string; lang: string; created_at: string | Date }[]> {
  if (!sql) return DEMO_LISTINGS.map(({ slug, lang, created_at }) => ({ slug, lang, created_at }));
  return sql`select slug, lang, created_at from listings where status = 'published' order by created_at desc limit 40000`;
}

// --- Contacts (simulateur, dossiers confidentiels) ---

export type Lead = { id: number; kind: string; email: string; name: string | null; locale: string; payload: Record<string, unknown>; created_at: string | Date };

let leadsReady: Promise<unknown> | null = null;
function ensureLeads() {
  if (!sql) return Promise.resolve();
  leadsReady ??= sql`
    create table if not exists leads (
      id bigserial primary key,
      kind text not null,
      email text not null,
      name text,
      locale text not null,
      payload jsonb not null default '{}'::jsonb,
      created_at timestamptz not null default now()
    )`;
  return leadsReady;
}

export async function createLead(kind: string, email: string, name: string | null, locale: string, payload: Record<string, unknown>): Promise<void> {
  if (!sql) return;
  await ensureLeads();
  await sql`insert into leads (kind, email, name, locale, payload) values (${kind}, ${email}, ${name}, ${locale}, ${sql.json(payload as never)})`;
}

export async function recentLeads(): Promise<Lead[]> {
  if (!sql) return [];
  await ensureLeads();
  return sql<Lead[]>`select * from leads order by created_at desc limit 200`;
}

export async function ensureSchema(): Promise<void> {
  if (!sql) return;
  const { SCHEMA } = await import('./schema');
  for (let i = 0; i < 40; i++) {
    try {
      await sql.unsafe(SCHEMA);
      console.log('schema ok');
      return;
    } catch (e) {
      console.error('schema: base pas prête, nouvel essai', (e as Error).message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

// --- Comptes utilisateurs ---

export type UserRow = { id: number; email: string; name: string; pass_hash: string; is_admin: boolean };

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  if (!sql) return null;
  const rows = await sql<UserRow[]>`select id, email, name, pass_hash, is_admin from users where email = ${email.toLowerCase()}`;
  return rows[0] || null;
}

export async function createUser(email: string, name: string, passHash: string, isAdmin: boolean): Promise<number | null> {
  if (!sql) return null;
  const rows = await sql<{ id: number }[]>`
    insert into users ${sql({ email: email.toLowerCase(), name, pass_hash: passHash, is_admin: isAdmin })}
    on conflict (email) do nothing returning id`;
  return rows[0]?.id ?? null;
}

export type MyListing = { id: number; slug: string; title: string; status: string; kind: string; views: number; inquiries: number; created_at: string | Date };

/** Annonces déposées depuis le compte, avec vues et demandes de contact reçues. */
export async function listingsOfUser(userId: number): Promise<MyListing[]> {
  if (!sql) return [];
  return sql<MyListing[]>`
    select l.id, l.slug, l.title, l.status, l.kind, l.views, l.created_at,
      (select count(*)::int from inquiries i where i.listing_id = l.id) as inquiries
    from listings l where l.user_id = ${userId} order by l.created_at desc`;
}

export async function countView(listingId: number): Promise<void> {
  if (!sql) return;
  await sql`update listings set views = views + 1 where id = ${listingId}`;
}

export async function adminStats(): Promise<{ users: number; published: number; pending: number; views: number; inquiries: number; leads: number }> {
  if (!sql) return { users: 0, published: 0, pending: 0, views: 0, inquiries: 0, leads: 0 };
  const [r] = await sql<{ users: number; published: number; pending: number; views: number; inquiries: number }[]>`
    select (select count(*)::int from users) as users,
      (select count(*)::int from listings where status = 'published' and origin = 'direct') as published,
      (select count(*)::int from listings where status = 'pending') as pending,
      (select coalesce(sum(views), 0)::int from listings) as views,
      (select count(*)::int from inquiries) as inquiries`;
  let leads = 0;
  try { leads = (await sql<{ n: number }[]>`select count(*)::int as n from leads`)[0].n; } catch { /* table créée au premier contact */ }
  return { ...r, leads };
}
