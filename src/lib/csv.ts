import { locales, slugify } from './i18n';
import { sectorName, EU_COUNTRIES, countryName, isCountry, isSector, SECTORS, SECTOR_KEYS } from './taxonomy';
import type { NewListing } from './store';

/**
 * Dépôt en masse d'annonces par fichier CSV (courtiers, cabinets de cession).
 * Colonnes reconnues (en-têtes en français ou en anglais, séparateur virgule, point-virgule ou tabulation) :
 * title, summary, description, country, region, sector, price_eur, revenue_eur, ebitda_eur, employees, founded, reason, url
 */
export const CSV_COLUMNS = ['title', 'summary', 'description', 'country', 'region', 'sector', 'price_eur', 'revenue_eur', 'ebitda_eur', 'employees', 'founded', 'reason', 'url'] as const;
export const CSV_MAX_ROWS = 1000;
const MAX_PRICE = 5_000_000;

const ALIASES: Record<string, (typeof CSV_COLUMNS)[number]> = {
  titre: 'title', titel: 'title', titulo: 'title', titolo: 'title', title: 'title',
  resume: 'summary', summary: 'summary', zusammenfassung: 'summary', resumen: 'summary', riassunto: 'summary',
  description: 'description', beschreibung: 'description', descripcion: 'description', descrizione: 'description',
  pays: 'country', country: 'country', land: 'country', pais: 'country', paese: 'country',
  region: 'region', ville: 'region', city: 'region', ort: 'region', localisation: 'region', location: 'region',
  secteur: 'sector', sector: 'sector', branche: 'sector', settore: 'sector',
  prix: 'price_eur', price: 'price_eur', 'price-eur': 'price_eur', preis: 'price_eur', precio: 'price_eur', prezzo: 'price_eur', 'prix-eur': 'price_eur',
  ca: 'revenue_eur', 'chiffre-d-affaires': 'revenue_eur', revenue: 'revenue_eur', 'revenue-eur': 'revenue_eur', umsatz: 'revenue_eur', facturacion: 'revenue_eur', fatturato: 'revenue_eur',
  ebe: 'ebitda_eur', ebitda: 'ebitda_eur', 'ebitda-eur': 'ebitda_eur',
  salaries: 'employees', effectif: 'employees', employees: 'employees', mitarbeiter: 'employees', empleados: 'employees', dipendenti: 'employees',
  creation: 'founded', founded: 'founded', 'annee-de-creation': 'founded', gruendungsjahr: 'founded',
  motif: 'reason', reason: 'reason', 'motif-de-cession': 'reason',
  url: 'url', lien: 'url', link: 'url',
};

/** Lecteur CSV tolérant : guillemets, retours à la ligne dans les champs, BOM, séparateur détecté. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const head = src.slice(0, src.indexOf('\n') === -1 ? src.length : src.indexOf('\n'));
  const count = (c: string) => head.split(c).length;
  const sep = count('\t') > count(';') && count('\t') > count(',') ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

const COUNTRY_BY_NAME = new Map<string, string>();
for (const c of EU_COUNTRIES) for (const l of locales) COUNTRY_BY_NAME.set(slugify(countryName(c, l)), c);
const SECTOR_BY_NAME = new Map<string, string>();
for (const k of SECTOR_KEYS) for (const l of locales) SECTOR_BY_NAME.set(slugify(sectorName(k, l)), k);

const money = (v: string): number | null => {
  const s = v.replace(/[.,]\d{1,2}\s*(€|eur)?\s*$/i, '').replace(/\D/g, '');
  if (!s) return null;
  const n = parseInt(s, 10);
  return Number.isFinite(n) && n > 0 && n < 2_000_000_000 ? n : null;
};

export function parseListingsCsv(
  text: string,
  ctx: { country: string; lang: string; contactName: string; contactEmail: string },
): { items: (NewListing & { source_url: string | null })[]; rejected: number } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { items: [], rejected: 0 };
  const cols = rows[0].map((h) => ALIASES[slugify(h)] ?? null);
  if (!cols.includes('title')) return { items: [], rejected: rows.length - 1 };
  const items: (NewListing & { source_url: string | null })[] = [];
  let rejected = 0;
  for (const r of rows.slice(1, CSV_MAX_ROWS + 1)) {
    const v: Partial<Record<(typeof CSV_COLUMNS)[number], string>> = {};
    cols.forEach((c, i) => { if (c && r[i] != null) v[c] = r[i].trim(); });
    const title = (v.title || '').slice(0, 160);
    const description = (v.description || '').slice(0, 8000);
    const summary = (v.summary || description).replace(/\s+/g, ' ').slice(0, 300);
    const rawCountry = (v.country || '').trim();
    const country = isCountry(rawCountry.toUpperCase()) ? rawCountry.toUpperCase() : COUNTRY_BY_NAME.get(slugify(rawCountry)) || ctx.country;
    const rawSector = (v.sector || '').trim();
    const sector = isSector(rawSector.toLowerCase()) ? rawSector.toLowerCase() : SECTOR_BY_NAME.get(slugify(rawSector)) || 'other';
    const price = money(v.price_eur || '');
    let url: string | null = null;
    try {
      const u = new URL(v.url || '');
      if (u.protocol === 'https:' || u.protocol === 'http:') url = u.toString().slice(0, 500);
    } catch {}
    const founded = money(v.founded || '');
    if (title.length < 10 || summary.length < 20 || !isCountry(country) || (price != null && price > MAX_PRICE)) {
      rejected++;
      continue;
    }
    items.push({
      title,
      summary,
      description,
      lang: ctx.lang,
      country,
      region: (v.region || '').slice(0, 120) || null,
      sector,
      price_eur: price,
      revenue_eur: money(v.revenue_eur || ''),
      ebitda_eur: money(v.ebitda_eur || ''),
      employees: money(v.employees || ''),
      founded: founded && founded >= 1700 && founded <= 2100 ? founded : null,
      reason: (v.reason || '').slice(0, 200) || null,
      contact_name: ctx.contactName,
      contact_email: ctx.contactEmail,
      source_url: url,
    });
  }
  rejected += Math.max(0, rows.length - 1 - CSV_MAX_ROWS);
  return { items, rejected };
}

export const CSV_TEMPLATE =
  'title;summary;description;country;region;sector;price_eur;revenue_eur;ebitda_eur;employees;founded;reason;url\n' +
  'Menuiserie industrielle, 12 salariés, Grand Est;Fabricant de menuiseries bois et aluminium, clientèle de promoteurs régionaux, carnet de commandes de 8 mois.;;FR;Grand Est;industry;850000;1900000;260000;12;1998;Départ à la retraite;https://www.exemple.fr/annonce/123\n';
