import segments from '../../segments.json';

export const locales = ['fr', 'en', 'de', 'es', 'it'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const localeNames: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  it: 'Italiano',
};

export type Segment = keyof typeof segments;

export function isLocale(v: string): v is Locale {
  return (locales as readonly string[]).includes(v);
}

/** Chemin localisé : href('fr', 'listings', 'abc') -> /fr/annonces/abc */
export function href(locale: Locale, segment?: Segment, rest?: string): string {
  let p = `/${locale}`;
  if (segment) p += `/${segments[segment][locale]}`;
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
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatEur(n: number | null | undefined, locale: Locale): string | null {
  if (n == null) return null;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
}
