import { CoreLocale, isCore, Locale, locales, slugify, slugOr } from './i18n';
import { packOf } from './packs';

/** Pays couverts : les 27 États membres de l'UE et le Royaume-Uni (codes ISO 3166-1 alpha-2). */
export const EU_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB',
] as const;
export type Country = (typeof EU_COUNTRIES)[number];

export function isCountry(v: string): v is Country {
  return (EU_COUNTRIES as readonly string[]).includes(v);
}

export function countryName(code: string, locale: Locale): string {
  return new Intl.DisplayNames([locale], { type: 'region' }).of(code) || code;
}

export function countrySlug(code: string, locale: Locale): string {
  return slugOr(countryName(code, locale), countryName(code, 'en'));
}

export function countryFromSlug(slug: string, locale: Locale): Country | null {
  return EU_COUNTRIES.find((c) => countrySlug(c, locale) === slug) || null;
}

export function countriesSorted(locale: Locale): { code: Country; name: string }[] {
  return EU_COUNTRIES.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) =>
    a.name.localeCompare(b.name, locale),
  );
}

export const SECTORS = {
  industry: { fr: 'Industrie', en: 'Manufacturing', de: 'Industrie', es: 'Industria', it: 'Industria' },
  construction: { fr: 'BTP', en: 'Construction', de: 'Bau', es: 'Construcción', it: 'Edilizia' },
  retail: { fr: 'Commerce', en: 'Retail', de: 'Handel', es: 'Comercio', it: 'Commercio' },
  hospitality: { fr: 'Hôtels et restaurants', en: 'Hotels and restaurants', de: 'Hotels und Gastronomie', es: 'Hoteles y restaurantes', it: 'Hotel e ristoranti' },
  services: { fr: 'Services aux entreprises', en: 'Business services', de: 'Dienstleistungen', es: 'Servicios a empresas', it: 'Servizi alle imprese' },
  tech: { fr: 'Logiciels et IT', en: 'Software and IT', de: 'Software und IT', es: 'Software e IT', it: 'Software e IT' },
  ecommerce: { fr: 'E-commerce', en: 'E-commerce', de: 'Onlinehandel', es: 'Comercio electrónico', it: 'E-commerce' },
  health: { fr: 'Santé', en: 'Healthcare', de: 'Gesundheit', es: 'Salud', it: 'Sanità' },
  transport: { fr: 'Transport et logistique', en: 'Transport and logistics', de: 'Transport und Logistik', es: 'Transporte y logística', it: 'Trasporti e logistica' },
  food: { fr: 'Agroalimentaire', en: 'Food and beverage', de: 'Lebensmittel', es: 'Alimentación', it: 'Alimentare' },
  crafts: { fr: 'Artisanat', en: 'Crafts and trades', de: 'Handwerk', es: 'Oficios', it: 'Artigianato' },
  other: { fr: 'Autres activités', en: 'Other', de: 'Sonstige', es: 'Otros', it: 'Altro' },
} as const satisfies Record<string, Record<CoreLocale, string>>;

export type Sector = keyof typeof SECTORS;
export const SECTOR_KEYS = Object.keys(SECTORS) as Sector[];

export function isSector(v: string): v is Sector {
  return v in SECTORS;
}

export function sectorName(key: string, locale: Locale): string {
  if (!isSector(key)) return key;
  return isCore(locale) ? SECTORS[key][locale] : packOf(locale).sectors?.[key] || SECTORS[key].en;
}

export function sectorSlug(key: Sector, locale: Locale): string {
  return slugOr(sectorName(key, locale), SECTORS[key].en);
}

export function sectorFromSlug(slug: string, locale: Locale): Sector | null {
  return SECTOR_KEYS.find((k) => sectorSlug(k, locale) === slug) || null;
}

export { locales };
