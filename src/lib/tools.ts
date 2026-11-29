import { extraLocales, type Locale } from './i18n';
import { packOf } from './packs';

/**
 * Simulateurs. Barèmes français vérifiés le 28/11/2026 :
 * - fonds de commerce : CGI art. 719 (0 % jusqu'à 23 000 €, 3 % jusqu'à 200 000 €, 5 % au-delà), minimum 25 € (art. 674) ;
 * - droits sociaux : CGI art. 726 (actions 0,1 %, parts sociales 3 % après abattement de 23 000 € au prorata, prépondérance immobilière 5 %) ;
 * - plus-value de titres : PFU 31,4 % depuis le 01/01/2026 (12,8 % d'impôt + 18,6 % de prélèvements sociaux), abattement fixe
 *   de 500 000 € du dirigeant partant à la retraite (CGI art. 150-0 D ter, jusqu'au 31/12/2031) sur la seule part impôt.
 */
export type ToolKey = 'financing' | 'lbo' | 'fonds' | 'shares' | 'gain';

export const TOOL_SLUGS: Record<ToolKey, Partial<Record<Locale, string>>> = {
  financing: {
    fr: 'financement-reprise-entreprise', en: 'business-acquisition-loan', de: 'unternehmenskauf-finanzierung',
    es: 'financiacion-compra-empresa', it: 'finanziamento-acquisto-azienda',
  },
  lbo: { fr: 'simulateur-lbo', en: 'lbo-calculator', de: 'lbo-rechner', es: 'simulador-lbo', it: 'simulatore-lbo' },
  fonds: { fr: 'frais-cession-fonds-de-commerce' },
  shares: { fr: 'droits-enregistrement-cession-parts-actions' },
  gain: { fr: 'plus-value-cession-entreprise' },
};

// Langues supplémentaires : slugs des simulateurs sans barème national (financement, LBO) fournis par le pack.
for (const l of extraLocales) {
  const s = packOf(l).misc?.toolSlugs as { financing?: string; lbo?: string } | undefined;
  if (s?.financing) TOOL_SLUGS.financing[l] = s.financing;
  if (s?.lbo) TOOL_SLUGS.lbo[l] = s.lbo;
}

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

/**
 * LBO simplifié sur 5 ans : toute la trésorerie disponible rembourse la dette senior (cash sweep), le crédit-vendeur est
 * soldé à la sortie. Impôt calculé sur EBE - investissements - intérêts (amortissements ignorés) : hypothèse de travail.
 */
export function lbo(i: { price: number; ebitda: number; equity: number; vendor: number; rate: number; growth: number; capex: number; tax: number; exit: number }) {
  const debt0 = Math.max(0, i.price - i.equity - i.vendor);
  let debt = debt0;
  let cash = 0;
  let e = i.ebitda;
  const years: { y: number; ebitda: number; fcf: number; debt: number }[] = [];
  for (let y = 1; y <= 5; y++) {
    e *= 1 + i.growth / 100;
    const interest = debt * (i.rate / 100);
    const capex = e * (i.capex / 100);
    const taxes = Math.max(0, e - capex - interest) * (i.tax / 100);
    const fcf = e - capex - taxes - interest;
    const repay = Math.min(debt, Math.max(0, fcf));
    debt -= repay;
    cash += fcf - repay;
    years.push({ y, ebitda: r(e), fcf: r(fcf), debt: r(debt) });
  }
  const ev = e * i.exit;
  const exitEquity = ev - debt - i.vendor + cash;
  const mom = i.equity > 0 ? exitEquity / i.equity : null;
  const irr = mom != null && mom > 0 ? Math.pow(mom, 1 / 5) - 1 : null;
  return { debt0: r(debt0), entry: i.ebitda > 0 ? i.price / i.ebitda : null, leverage: i.ebitda > 0 ? debt0 / i.ebitda : null, years, ev: r(ev), exitEquity: r(exitEquity), mom, irr };
}
