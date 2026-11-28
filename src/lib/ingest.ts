import { isCountry, isSector } from './taxonomy';
import { sourceById } from './sources';
import { MAX_PRICE_EUR, PartnerItem, upsertPartnerListings } from './store';

/**
 * Ingestion d'un lot d'annonces partenaires.
 * Refuse toute source sans accord (agreement: true dans src/lib/sources.ts).
 * Format attendu par annonce : { externalId, url, title, summary?, lang, country, region?, sector, priceEur? }
 */
export async function ingest(sourceId: string, raw: unknown): Promise<{ accepted: number; rejected: number }> {
  const source = sourceById(sourceId);
  if (!source || !source.agreement) throw new Error('source_not_authorized');
  if (!Array.isArray(raw)) throw new Error('invalid_payload');

  const host = new URL(source.url).hostname.replace(/^www\./, '');
  const valid: PartnerItem[] = [];
  for (const r of raw.slice(0, 5000) as Record<string, unknown>[]) {
    const price = r.priceEur == null ? null : Number(r.priceEur);
    let urlOk = false;
    try {
      const u = new URL(String(r.url));
      const h = u.hostname.replace(/^www\./, '');
      urlOk = u.protocol === 'https:' && (h === host || h.endsWith(`.${host}`));
    } catch {}
    if (
      urlOk &&
      r.externalId != null &&
      typeof r.title === 'string' && r.title.length >= 5 &&
      typeof r.lang === 'string' && /^[a-z]{2}$/.test(r.lang) &&
      typeof r.country === 'string' && isCountry(r.country) &&
      typeof r.sector === 'string' && isSector(r.sector) &&
      (price == null || (Number.isFinite(price) && price > 0 && price <= MAX_PRICE_EUR))
    ) {
      valid.push({
        externalId: String(r.externalId),
        url: String(r.url),
        title: r.title,
        summary: typeof r.summary === 'string' ? r.summary : '',
        lang: r.lang,
        country: r.country,
        region: typeof r.region === 'string' ? r.region : undefined,
        sector: r.sector,
        priceEur: price,
      });
    }
  }
  const accepted = await upsertPartnerListings(sourceId, valid);
  return { accepted, rejected: raw.length - valid.length };
}

export function bearerOk(req: Request): boolean {
  const token = process.env.INGEST_TOKEN;
  return !!token && req.headers.get('authorization') === `Bearer ${token}`;
}
