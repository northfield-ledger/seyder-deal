import type { Locale } from './i18n';

/**
 * Simulateurs. Barèmes français vérifiés le 28/11/2026 :
 * - fonds de commerce : CGI art. 719 (0 % jusqu'à 23 000 €, 3 % jusqu'à 200 000 €, 5 % au-delà), minimum 25 € (art. 674) ;
 * - droits sociaux : CGI art. 726 (actions 0,1 %, parts sociales 3 % après abattement de 23 000 € au prorata, prépondérance immobilière 5 %) ;
 * - plus-value de titres : PFU 31,4 % depuis le 01/01/2026 (12,8 % d'impôt + 18,6 % de prélèvements sociaux), abattement fixe
 *   de 500 000 € du dirigeant partant à la retraite (CGI art. 150-0 D ter, jusqu'au 31/12/2031) sur la seule part impôt.
 */
export type ToolKey = 'financing' | 'fonds' | 'shares' | 'gain';

export const TOOL_SLUGS: Record<ToolKey, Partial<Record<Locale, string>>> = {
  financing: {
    fr: 'financement-reprise-entreprise', en: 'business-acquisition-loan', de: 'unternehmenskauf-finanzierung',
    es: 'financiacion-compra-empresa', it: 'finanziamento-acquisto-azienda',
  },
  fonds: { fr: 'frais-cession-fonds-de-commerce' },
  shares: { fr: 'droits-enregistrement-cession-parts-actions' },
  gain: { fr: 'plus-value-cession-entreprise' },
};

export const TOOL_KEYS = Object.keys(TOOL_SLUGS) as ToolKey[];

export function toolFromSlug(locale: Locale, slug: string): ToolKey | null {
  return TOOL_KEYS.find((k) => TOOL_SLUGS[k][locale] === slug) ?? null;
}

export function toolsFor(locale: Locale): ToolKey[] {
  return TOOL_KEYS.filter((k) => TOOL_SLUGS[k][locale]);
}

const r = (n: number) => Math.round(n);

/** Droits d'enregistrement sur une cession de fonds de commerce (CGI art. 719). */
export function fondsDuties(price: number, family: boolean) {
  const base = Math.max(0, price - (family ? 500_000 : 0));
  const t2 = Math.max(0, Math.min(base, 200_000) - 23_000) * 0.03;
  const t3 = Math.max(0, base - 200_000) * 0.05;
  const raw = t2 + t3;
  const total = price > 0 ? Math.max(25, r(raw)) : 0;
  return { base, t2: r(t2), t3: r(t3), total, rate: price > 0 ? total / price : 0 };
}

/** Droits d'enregistrement sur une cession de titres (CGI art. 726). */
export function shareDuties(kind: 'actions' | 'parts' | 'immo', price: number, sold: number, totalParts: number) {
  let allowance = 0;
  let rate = 0.001;
  if (kind === 'immo') rate = 0.05;
  if (kind === 'parts') {
    rate = 0.03;
    allowance = totalParts > 0 ? Math.min(price, (23_000 * Math.min(sold, totalParts)) / totalParts) : 0;
  }
  const base = Math.max(0, price - allowance);
  const total = price > 0 ? Math.max(25, r(base * rate)) : 0;
  return { allowance: r(allowance), base: r(base), rate, total };
}

/** Plus-value de cession de titres par une personne physique, au prélèvement forfaitaire unique. */
export function gainTax(price: number, cost: number, retirement: boolean) {
  const gain = Math.max(0, price - cost);
  const taxable = Math.max(0, gain - (retirement ? 500_000 : 0));
  const ir = r(taxable * 0.128);
  const social = r(gain * 0.186);
  return { gain, taxable, ir, social, total: ir + social, net: price - ir - social, rate: gain > 0 ? (ir + social) / gain : 0 };
}

/** Plan de financement d'une reprise : dette senior à annuités constantes, crédit-vendeur éventuel. */
export function financing(price: number, equity: number, vendor: number, ratePct: number, years: number, ebitda: number) {
  const debt = Math.max(0, price - equity - vendor);
  const i = ratePct / 100;
  const annuity = debt === 0 ? 0 : i === 0 ? debt / years : (debt * i) / (1 - Math.pow(1 + i, -years));
  return {
    debt: r(debt),
    annuity: r(annuity),
    monthly: r(annuity / 12),
    interest: r(annuity * years - debt),
    equityShare: price > 0 ? equity / price : 0,
    leverage: ebitda > 0 ? debt / ebitda : null, // dette senior / EBE
    coverage: annuity > 0 && ebitda > 0 ? ebitda / annuity : null, // EBE / annuité
  };
}
