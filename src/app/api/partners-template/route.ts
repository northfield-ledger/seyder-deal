import { CSV_TEMPLATE } from '@/lib/csv';

// GET /api/partners-template : modèle CSV pour le dépôt en masse.
export function GET() {
  return new Response('﻿' + CSV_TEMPLATE, {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="seyder-deal-listings.csv"' },
  });
}
