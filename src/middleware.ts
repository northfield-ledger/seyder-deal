import { NextRequest, NextResponse } from 'next/server';
import { defaultLocale, isLocale, SITE_URL } from './lib/i18n';

const CANONICAL = new URL(SITE_URL);

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Un seul domaine indexé : www et l'adresse technique redirigent vers le domaine principal.
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(':')[0];
  if (CANONICAL.protocol === 'https:' && host && host !== CANONICAL.hostname && host !== 'localhost' && host !== '127.0.0.1') {
    return NextResponse.redirect(`${CANONICAL.origin}${pathname}${search}`, 308);
  }
  // "/" -> langue du navigateur parmi fr, en, de, es, it.
  if (pathname === '/') {
    const accept = req.headers.get('accept-language') || '';
    const wanted = accept.split(',').map((p) => p.split(';')[0].trim().slice(0, 2).toLowerCase());
    const locale = wanted.find(isLocale) || defaultLocale;
    return NextResponse.redirect(new URL(`/${locale}`, req.url), 307);
  }
  // Tout chemin qui ne commence pas par une langue connue : 404 propre.
  if (!pathname.includes('.') && !isLocale(pathname.split('/')[1])) {
    return new NextResponse('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  return NextResponse.next();
}

// Exclut l'API, les fichiers internes de Next et tout fichier avec extension (robots.txt, sitemap.xml...).
export const config = { matcher: ['/((?!api|_next).*)'] };
