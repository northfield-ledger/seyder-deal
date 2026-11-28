import type { Country } from './taxonomy';

/**
 * Registre des plateformes tierces.
 *
 * - Toutes les entrées apparaissent dans l'annuaire (simple lien sortant, aucun contenu repris).
 * - Seules celles avec `agreement: true` peuvent alimenter le site (API /api/ingest ou feedUrl).
 *   Ne passer `agreement` à true qu'après accord écrit ou licence de flux, et noter la référence.
 */
export type Source = {
  id: string;
  name: string;
  url: string;
  countries: Country[];
  kind: 'public' | 'private';
  agreement: boolean;
  agreementRef?: string; // ex. "contrat du 2027-01-15"
  feedUrl?: string; // flux JSON fourni par le partenaire (voir README)
};

export const SOURCES: Source[] = [
  { id: 'bpifrance', name: 'Bourse de la Transmission (Bpifrance)', url: 'https://reprise-entreprise.bpifrance.fr/', countries: ['FR'], kind: 'public', agreement: false },
  { id: 'transentreprise', name: 'Transentreprise (CCI, CMA)', url: 'https://www.transentreprise.com', countries: ['FR'], kind: 'public', agreement: false },
  { id: 'fusacq', name: 'Fusacq', url: 'https://www.fusacq.com', countries: ['FR'], kind: 'private', agreement: false },
  { id: 'cessionpme', name: 'Cession PME', url: 'https://www.cessionpme.com', countries: ['FR'], kind: 'private', agreement: false },
  { id: 'nexxt-change', name: 'nexxt-change', url: 'https://www.nexxt-change.org', countries: ['DE'], kind: 'public', agreement: false },
  { id: 'dub', name: 'Deutsche Unternehmerbörse (DUB)', url: 'https://www.dub.de', countries: ['DE', 'AT'], kind: 'private', agreement: false },
];

export function sourceById(id: string | null | undefined): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}

export function sourcesForCountry(country: Country): Source[] {
  return SOURCES.filter((s) => s.countries.includes(country));
}
