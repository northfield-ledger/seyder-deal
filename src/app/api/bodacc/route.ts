import { NextResponse } from 'next/server';
import { bodaccStatus } from '@/lib/bodacc';

export const dynamic = 'force-dynamic';

// GET /api/bodacc : état de la synchronisation BODACC (compteurs, dernière parution, dernière erreur). Aucune donnée privée.
export async function GET() {
  try {
    return NextResponse.json(await bodaccStatus(), { headers: { 'X-Robots-Tag': 'noindex' } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
