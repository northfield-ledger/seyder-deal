import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/actions';
import { successionCsv } from '@/lib/succession';

export const dynamic = 'force-dynamic';

// GET /api/succession?dept=10&sector=industry : export CSV réservé au back-office.
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Forbidden', { status: 403 });
  const sp = req.nextUrl.searchParams;
  const csv = await successionCsv(sp.get('dept') || undefined, sp.get('sector') || undefined);
  return new NextResponse(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="pme-a-transmettre.csv"', 'X-Robots-Tag': 'noindex' } });
}
