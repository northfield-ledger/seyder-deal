import { db } from './store';
import type { ProcRow } from './bodacc';

export const STAGES = ['watch', 'study', 'contact', 'offer', 'dropped'] as const;
export type Stage = (typeof STAGES)[number];
export const isStage = (s: string): s is Stage => (STAGES as readonly string[]).includes(s);
export type FavKind = 'listing' | 'company';

export async function favSet(userId: number, kind: FavKind): Promise<Set<string>> {
  if (!db) return new Set();
  const rows = await db<{ ref: string }[]>`select ref from favorites where user_id = ${userId} and kind = ${kind}`;
  return new Set(rows.map((r) => r.ref));
}

/** Ajoute ou retire un favori. Renvoie true si le favori existe après l'appel. */
export async function toggleFav(userId: number, kind: FavKind, ref: string): Promise<boolean> {
  if (!db) return false;
  const del = await db`delete from favorites where user_id = ${userId} and kind = ${kind} and ref = ${ref} returning ref`;
  if (del.length) return false;
  const [{ n }] = await db<{ n: number }[]>`select count(*)::int as n from favorites where user_id = ${userId}`;
  if (Number(n) >= 500) return false;
  await db`insert into favorites (user_id, kind, ref) values (${userId}, ${kind}, ${ref}) on conflict do nothing`;
  return true;
}

export async function updateFav(userId: number, kind: FavKind, ref: string, stage: Stage, note: string): Promise<void> {
  if (!db) return;
  await db`update favorites set stage = ${stage}, note = ${note || null} where user_id = ${userId} and kind = ${kind} and ref = ${ref}`;
}

export type CompanyFav = ProcRow & { stage: Stage; note: string | null };
export async function companyFavs(userId: number): Promise<CompanyFav[]> {
  if (!db) return [];
  return db<CompanyFav[]>`
    select p.siren, p.pub_date::text as pub_date, p.kind, p.nature, p.name, p.dept, p.dept_name, p.city, p.tribunal, p.sector, p.naf, p.staff, p.url, p.fin, p.country, f.stage, f.note
    from favorites f join bodacc_proc p on p.siren = f.ref
    where f.user_id = ${userId} and f.kind = 'company' order by f.created_at desc`;
}

export type ListingFav = { id: number; slug: string; title: string; country: string; price_eur: number | null; status: string; stage: Stage; note: string | null };
export async function listingFavs(userId: number): Promise<ListingFav[]> {
  if (!db) return [];
  return db<ListingFav[]>`
    select l.id, l.slug, l.title, l.country, l.price_eur, l.status, f.stage, f.note
    from favorites f join listings l on l.id::text = f.ref
    where f.user_id = ${userId} and f.kind = 'listing' order by f.created_at desc`;
}

export type Workspace = { offer?: Record<string, string>; bp?: Record<string, string>; docs?: Record<string, boolean>; deadline?: string };
export async function getWorkspace(userId: number, siren: string): Promise<(CompanyFav & { data: Workspace | null }) | null> {
  if (!db) return null;
  const rows = await db<(CompanyFav & { data: Workspace | null })[]>`
    select p.siren, p.pub_date::text as pub_date, p.kind, p.nature, p.name, p.dept, p.dept_name, p.city, p.tribunal, p.sector, p.naf, p.staff, p.url, p.fin, p.country, f.stage, f.note, f.data
    from favorites f join bodacc_proc p on p.siren = f.ref
    where f.user_id = ${userId} and f.kind = 'company' and f.ref = ${siren}`;
  return rows[0] ?? null;
}
export async function saveWorkspaceData(userId: number, siren: string, data: Workspace): Promise<void> {
  if (!db) return;
  await db`update favorites set data = ${db.json(data as never)} where user_id = ${userId} and kind = 'company' and ref = ${siren}`;
}
