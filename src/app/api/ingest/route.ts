import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { bearerOk, ingest } from '@/lib/ingest';

// POST /api/ingest  { "source": "<id>", "listings": [ ... ] }   Authorization: Bearer INGEST_TOKEN
export async function POST(req: Request) {
  if (!bearerOk(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const res = await ingest(String(body.source), body.listings);
    revalidatePath('/', 'layout');
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
