import type { Sector } from './taxonomy';

/**
 * Simulateur de valorisation : méthode du multiple d'EBE (EBITDA), dette nette déduite.
 * Valeur des titres = multiple x EBE - dettes financières nettes (formule Bpifrance Création).
 *
 * Les fourchettes de multiples ci-dessous sont des HYPOTHÈSES Seyder Deal, calées dans la plage
 * de 3 à 8 fois l'EBE couramment citée pour les PME, avec une bande basse pour le commerce et la
 * restauration. Elles sont affichées à l'utilisateur et doivent être revues régulièrement.
 */
const BANDS: Record<'low' | 'mid' | 'high', [number, number]> = {
  low: [2.5, 4.5],
  mid: [4, 6],
  high: [5, 8],
};

const SECTOR_BAND: Record<Sector, keyof typeof BANDS> = {
  retail: 'low', hospitality: 'low', crafts: 'low', construction: 'low', transport: 'low',
  industry: 'mid', services: 'mid', food: 'mid', health: 'mid', other: 'mid',
  tech: 'high', ecommerce: 'high',
};

export type ValuationInput = {
  sector: Sector;
  ebitda: number;
  netDebt: number;
  ownerDependent: boolean; // l'activité repose sur le dirigeant
  concentrated: boolean; // un client pèse plus de 30 % du chiffre d'affaires
  recurring: boolean; // plus de la moitié du chiffre d'affaires est récurrent
  growing: boolean; // croissance supérieure à 10 % par an
};

export type ValuationResult = { mLow: number; mHigh: number; evLow: number; evHigh: number; eqLow: number; eqHigh: number };

export function valuate(i: ValuationInput): ValuationResult {
  let [lo, hi] = BANDS[SECTOR_BAND[i.sector]];
  let adj = 0;
  if (i.ownerDependent) adj -= 0.5;
  if (i.concentrated) adj -= 0.5;
  if (i.recurring) adj += 0.5;
  if (i.growing) adj += 0.5;
  if (i.ebitda < 150_000) adj -= 0.5; // décote de taille
  lo = Math.max(1.5, lo + adj);
  hi = Math.max(lo + 0.5, hi + adj);
  const evLow = Math.round((i.ebitda * lo) / 1000) * 1000;
  const evHigh = Math.round((i.ebitda * hi) / 1000) * 1000;
  return { mLow: lo, mHigh: hi, evLow, evHigh, eqLow: Math.max(0, evLow - i.netDebt), eqHigh: Math.max(0, evHigh - i.netDebt) };
}
