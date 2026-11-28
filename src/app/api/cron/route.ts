import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { bearerOk, ingest } from '@/lib/ingest';
import { SOURCES } from '@/lib/sources';

export const dynamic = 'force-dynamic';

// GET /api/cron : tire les flux JSON des partenaires sous accord (feedUrl). Authorization: Bearer INGEST_TOKEN
export async function GET(req: Request) {
  if (!bearerOk(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const report: Record<string, unknown> = {};
  for (const s of SOURCES.filter((x) => x.agreement && x.feedUrl)) {
    try {
      const r = await fetch(s.feedUrl!, { headers: { 'User-Agent': 'SeyderDealBot/1.0 (partner feed)' }, cache: 'no-store' });
      const data = await r.json();
      report[s.id] = await ingest(s.id, Array.isArray(data) ? data : data.listings);
    } catch (e) {
      report[s.id] = { error: (e as Error).message };
    }
  }
  revalidatePath('/', 'layout');
  return NextResponse.json(report);
}
