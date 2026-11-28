import { NextResponse } from 'next/server';
import { confirmAlert, removeAlert } from '@/lib/bodacc';
import { href, isLocale, SITE_URL } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

// GET /api/alerts?c=<jeton> confirme une alerte ; ?u=<jeton> la supprime.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const c = q.get('c');
  const u = q.get('u');
  const ok = (t: string | null) => !!t && /^[0-9a-f]{48}$/.test(t);
  let locale: string | null = null;
  let state = 'error';
  if (ok(c)) { locale = await confirmAlert(c!); if (locale) state = 'ok'; }
  else if (ok(u)) { locale = await removeAlert(u!); state = 'off'; }
  const l = locale && isLocale(locale) ? locale : 'en';
  return NextResponse.redirect(`${SITE_URL}${href(l, 'distressed')}?alert=${state}#alert`, 303);
}
