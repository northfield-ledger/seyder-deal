import segments from '../../segments.json';
import m_nl from './locales/nl.json';
import m_pt from './locales/pt.json';
import m_pl from './locales/pl.json';
import m_sv from './locales/sv.json';
import m_da from './locales/da.json';
import m_fi from './locales/fi.json';
import m_cs from './locales/cs.json';
import m_sk from './locales/sk.json';
import m_hu from './locales/hu.json';
import m_ro from './locales/ro.json';
import m_bg from './locales/bg.json';
import m_el from './locales/el.json';
import m_hr from './locales/hr.json';
import m_sl from './locales/sl.json';
import m_et from './locales/et.json';
import m_lv from './locales/lv.json';
import m_lt from './locales/lt.json';

/** Langues d'origine du site : tous les dictionnaires les contiennent en dur. */
export const coreLocales = ['fr', 'en', 'de', 'es', 'it'] as const;
export type CoreLocale = (typeof coreLocales)[number];
/** Autres langues officielles de l'UE : chacune a un pack dans src/lib/locales (<code>.json + <code>.ts). */
export const extraLocales = ['nl', 'pt', 'pl', 'sv', 'da', 'fi', 'cs', 'sk', 'hu', 'ro', 'bg', 'el', 'hr', 'sl', 'et', 'lv', 'lt'] as const;
export type ExtraLocale = (typeof extraLocales)[number];
export type Locale = CoreLocale | ExtraLocale;
type Meta = { name: string; ready: boolean; segments: Record<string, string> };
const META: Record<ExtraLocale, Meta> = { nl: m_nl, pt: m_pt, pl: m_pl, sv: m_sv, da: m_da, fi: m_fi, cs: m_cs, sk: m_sk, hu: m_hu, ro: m_ro, bg: m_bg, el: m_el, hr: m_hr, sl: m_sl, et: m_et, lv: m_lv, lt: m_lt };
/** Une langue supplémentaire n'est servie (routes, sitemap, hreflang) que si son pack est complet : pas de page en anglais sous une autre langue. */
export const locales: readonly Locale[] = [...coreLocales, ...extraLocales.filter((l) => META[l].ready)];
export const defaultLocale: Locale = 'en';
export const isCore = (l: string): l is CoreLocale => (coreLocales as readonly string[]).includes(l);

export const localeNames = Object.fromEntries([
  ['fr', 'Français'], ['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['it', 'Italiano'],
  ...extraLocales.map((l) => [l, META[l].name]),
]) as Record<Locale, string>;

export type Segment = keyof typeof segments;

export function isLocale(v: string): v is Locale {
  return (locales as readonly string[]).includes(v);
}

/** Segment d'URL localisé ; une langue supplémentaire sans traduction du segment garde le segment anglais. */
export function segmentFor(locale: Locale, segment: Segment): string {
  return isCore(locale) ? segments[segment][locale] : META[locale].segments[segment] || segments[segment].en;
}

/** Chemin localisé : href('fr', 'listings', 'abc') -> /fr/annonces/abc */
export function href(locale: Locale, segment?: Segment, rest?: string): string {
  let p = `/${locale}`;
  if (segment) p += `/${segmentFor(locale, segment)}`;
  if (rest) p += `/${rest}`;
  return p;
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export function abs(path: string): string {
  return SITE_URL + path;
}

/** Bloc alternates (canonical + hreflang) à partir d'un chemin par langue. */
export function alternates(locale: Locale, pathFor: (l: Locale) => string | null) {
  const languages: Record<string, string> = {};
  for (const l of locales) {
    const p = pathFor(l);
    if (p) languages[l] = abs(p);
  }
  const xDefault = pathFor(defaultLocale);
  if (xDefault) languages['x-default'] = abs(xDefault);
  return { canonical: abs(pathFor(locale) as string), languages };
}

export function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[łŁ]/g, 'l')
    .replace(/[đĐ]/g, 'd')
    .replace(/[øØ]/g, 'o')
    .replace(/[æÆ]/g, 'ae')
    .replace(/[œŒ]/g, 'oe')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Slug en caractères latins ; si le texte n'en contient pas (grec, bulgare), on prend le texte de repli. */
export function slugOr(s: string, fallback: string): string {
  const a = slugify(s);
  return a.length >= 2 ? a : slugify(fallback);
}

export function formatEur(n: number | null | undefined, locale: Locale): string | null {
  if (n == null) return null;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
}
