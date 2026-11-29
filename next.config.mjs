import { readdirSync, readFileSync } from 'node:fs';

const segments = JSON.parse(readFileSync(new URL('./segments.json', import.meta.url), 'utf8'));

// Langues supplémentaires : segments traduits dans src/lib/locales/<code>.json, servis seulement si "ready": true.
const dir = new URL('./src/lib/locales/', import.meta.url);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const meta = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  if (!meta.ready) continue;
  const code = f.replace('.json', '');
  for (const internal of Object.keys(segments)) segments[internal][code] = (meta.segments || {})[internal] || segments[internal].en;
}

// URL localisées (/fr/annonces) servies par les routes internes (/fr/listings).
const rewrites = [];
const redirects = [];
for (const [internal, byLocale] of Object.entries(segments)) {
  for (const [locale, localized] of Object.entries(byLocale)) {
    if (localized === internal) continue;
    rewrites.push({ source: `/${locale}/${localized}/:path*`, destination: `/${locale}/${internal}/:path*` });
    redirects.push({ source: `/${locale}/${internal}/:path*`, destination: `/${locale}/${localized}/:path*`, permanent: true });
  }
}

/** @type {import('next').NextConfig} */
export default {
  output: 'standalone',
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  async rewrites() {
    return rewrites;
  },
  async redirects() {
    return redirects;
  },
  async headers() {
    // Mode démo (pas de base) : annonces fictives, donc noindex sur tout le site.
    if (process.env.DATABASE_URL && process.env.NOINDEX !== '1') return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};
