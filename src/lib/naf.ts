import labels from './naf.json';

/** Libellés officiels de la NAF rév. 2 (INSEE), sous-classes. */
const NAF = labels as Record<string, string>;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const INDEX = Object.entries(NAF).map(([code, label]) => ({ code: code.replace('.', ''), text: norm(label) }));

// Mots courants qui ne figurent pas tels quels dans la nomenclature.
const SYNONYMS: Record<string, string[]> = {
  mode: ['habillement', 'vetement', 'chaussure', 'maroquinerie', 'textile', 'bijouterie', 'lingerie'],
  vetement: ['habillement', 'vetement'], pret: ['habillement'], luxe: ['maroquinerie', 'bijouterie', 'parfum', 'horlogerie'],
  restaurant: ['restauration', 'debits de boissons'], bar: ['debits de boissons'], cafe: ['debits de boissons'], traiteur: ['traiteur'],
  boulangerie: ['boulangerie', 'patisserie'], hotel: ['hotels', 'hebergement'], camping: ['camping'],
  btp: ['construction', 'maconnerie', 'travaux'], batiment: ['construction', 'maconnerie', 'travaux'], plomberie: ['plomberie', 'installation d\'eau'],
  electricien: ['installation electrique'], electricite: ['installation electrique', 'electricite'], peinture: ['peinture'],
  garage: ['entretien et reparation de vehicules', 'automobiles'], auto: ['automobiles', 'vehicules'], voiture: ['automobiles', 'vehicules'],
  informatique: ['informatique', 'programmation', 'logiciels'], logiciel: ['logiciels', 'programmation'], saas: ['logiciels', 'programmation'], web: ['programmation', 'portails internet', 'traitement de donnees'],
  ecommerce: ['vente a distance'], 'e-commerce': ['vente a distance'], coiffure: ['coiffure'], beaute: ['beaute', 'coiffure', 'parfumerie'],
  transport: ['transports', 'fret', 'demenagement', 'taxis'], logistique: ['entreposage', 'fret', 'messagerie'], taxi: ['taxis'],
  pharmacie: ['pharmaceutiques'], sante: ['medical', 'hospitalieres', 'infirmiers', 'dentaire', 'ambulances'], optique: ['optique'],
  immobilier: ['immobilier', 'immobilieres', 'biens immobiliers'], agence: ['agences'], pub: ['publicite'], marketing: ['publicite', 'etudes de marche'],
  conseil: ['conseil'], comptable: ['comptables'], avocat: ['juridiques'], architecte: ['architecture'], formation: ['enseignement', 'formation'],
  nettoyage: ['nettoyage'], securite: ['securite'], interim: ['travail temporaire'], sport: ['sport', 'sportifs'], fitness: ['sportifs', 'sport'],
  agriculture: ['culture', 'elevage'], vin: ['vigne', 'vinification', 'boissons'], alimentaire: ['alimentaire', 'alimentaires', 'alimentation'], epicerie: ['alimentation generale', 'superettes'],
  boucherie: ['viande', 'boucherie'], meuble: ['meubles'], bois: ['bois', 'menuiserie'], menuiserie: ['menuiserie'], metal: ['metaux', 'metalliques', 'mecanique industrielle'],
  industrie: ['fabrication'], usine: ['fabrication'], imprimerie: ['imprimerie', 'impression'], edition: ['edition'], energie: ['electricite', 'energie'],
  fleuriste: ['fleurs'], jardin: ['paysager', 'jardin'], paysagiste: ['paysager'], tourisme: ['voyage', 'voyagistes', 'hebergement touristique'], voyage: ['voyage', 'voyagistes'],
  creche: ['jeunes enfants'], ambulance: ['ambulances'], pompes: ['funeraires'], funeraire: ['funeraires'], jouet: ['jeux et jouets'], velo: ['cycles', 'bicyclettes'],
};

export function nafLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  const c = code.includes('.') ? code : `${code.slice(0, 2)}.${code.slice(2)}`;
  return NAF[c] ?? null;
}

/** Codes NAF (sans point) dont le libellé correspond au mot-clé ou à l'un de ses synonymes. */
export function nafSearch(q: string): string[] {
  const words = norm(q).split(/[^a-z0-9-]+/).filter((w) => w.length >= 3);
  if (!words.length) return [];
  const terms = new Set<string>();
  for (const w of words) {
    terms.add(w.length < 5 ? `${w}s?($|[^a-z])` : w); // mot court : mot entier, pour éviter mode -> modèles
    const s = SYNONYMS[w] || SYNONYMS[w.replace(/s$/, '')];
    if (s) for (const x of s) terms.add(x);
  }
  const res = [...terms].map((t) => new RegExp(`(^|[^a-z])${t}`));
  return INDEX.filter((e) => res.some((re) => re.test(e.text))).map((e) => e.code);
}
