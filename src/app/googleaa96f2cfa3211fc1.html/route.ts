// Fichier de validation Google Search Console (ne pas supprimer, sinon la propriété perd sa validation).
export const dynamic = 'force-static';
export function GET() {
  return new Response('google-site-verification: googleaa96f2cfa3211fc1.html', { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
