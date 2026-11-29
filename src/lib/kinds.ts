import type { CoreLocale, Locale } from './i18n';
import { pick } from './packs';

/** Nature de l'annonce : cession, recherche d'investisseurs ou recherche de partenaire. */
export const KINDS = ['sale', 'investors', 'partnership'] as const;
export type Kind = (typeof KINDS)[number];
export const isKind = (v: string): v is Kind => (KINDS as readonly string[]).includes(v);

const NAMES: Record<CoreLocale, Record<Kind, string>> = {
  fr: { sale: 'Cession', investors: "Recherche d'investisseurs", partnership: 'Recherche de partenaire' },
  en: { sale: 'For sale', investors: 'Seeking investors', partnership: 'Seeking a partner' },
  de: { sale: 'Verkauf', investors: 'Investor gesucht', partnership: 'Partner gesucht' },
  es: { sale: 'Venta', investors: 'Busca inversores', partnership: 'Busca socio' },
  it: { sale: 'Cessione', investors: 'Cerca investitori', partnership: 'Cerca partner' },
};
const LABEL: Record<CoreLocale, string> = { fr: "Type d'annonce", en: 'Listing type', de: 'Art des Inserats', es: 'Tipo de anuncio', it: 'Tipo di annuncio' };

export const kindName = (k: string | null | undefined, locale: Locale) => pick(NAMES, locale, 'kinds')[isKind(k || '') ? (k as Kind) : 'sale'];
export const kindLabel = (locale: Locale) => pick(LABEL, locale, 'kindLabel');
