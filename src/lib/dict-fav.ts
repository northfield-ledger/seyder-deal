import type { CoreLocale, Locale } from './i18n';
import { pick } from './packs';

const fr = {
  follow: 'Suivre', following: 'Suivi', followTitle: 'Ajouter à mes dossiers',
  dossiers: 'Mes dossiers', dossiersIntro: 'Les sociétés et annonces que vous suivez, avec votre étape et vos notes privées. Personne d’autre ne les voit.',
  noDossier: 'Aucun dossier suivi. Cliquez sur « Suivre » dans la liste des entreprises en difficulté ou sur une annonce.',
  browse: 'Voir les entreprises en difficulté',
  stage: 'Étape', note: 'Notes privées', save: 'Enregistrer', remove: 'Retirer',
  stages: { watch: 'À surveiller', study: 'En étude', contact: 'Contact pris', offer: 'Offre en préparation', dropped: 'Abandonné' } as Record<string, string>,
  analysis: 'Lecture rapide', growth: 'Évolution du chiffre d’affaires', margin: 'Marge nette', noFin: 'Comptes non publiés : demandez-les au mandataire.',
  offer: 'Préparer l’offre de reprise', open: 'Ouvrir le dossier : prévisionnel, offre, pièces', notice: 'Avis officiel', savedListings: 'Annonces suivies',
  benefits: ['Suivre des entreprises en difficulté et des annonces', 'Tenir un dossier par cible : étape, notes privées, lecture des comptes', 'Préparer une offre de reprise préremplie', 'Publier vos annonces et suivre visites et demandes'],
  benefitsTitle: 'Ce que le compte vous apporte',
};
type D = typeof fr;
const en: D = {
  follow: 'Follow', following: 'Following', followTitle: 'Add to my deal files',
  dossiers: 'My deal files', dossiersIntro: 'Companies and listings you follow, with your stage and private notes. Nobody else can see them.',
  noDossier: 'No file yet. Click “Follow” in the distressed companies list or on a listing.',
  browse: 'Browse distressed companies',
  stage: 'Stage', note: 'Private notes', save: 'Save', remove: 'Remove',
  stages: { watch: 'Watching', study: 'Under review', contact: 'Contact made', offer: 'Offer in preparation', dropped: 'Dropped' },
  analysis: 'Quick read', growth: 'Revenue change', margin: 'Net margin', noFin: 'Accounts not published: ask the insolvency practitioner.',
  offer: 'Prepare the takeover offer', open: 'Open the file: forecast, offer, documents', notice: 'Official notice', savedListings: 'Followed listings',
  benefits: ['Follow distressed companies and listings', 'Keep one file per target: stage, private notes, accounts at a glance', 'Prepare a pre-filled takeover offer', 'Post your listings and track visits and enquiries'],
  benefitsTitle: 'What the account gives you',
};
const de: D = {
  follow: 'Folgen', following: 'Gefolgt', followTitle: 'Zu meinen Vorgängen hinzufügen',
  dossiers: 'Meine Vorgänge', dossiersIntro: 'Unternehmen und Inserate, denen Sie folgen, mit Phase und privaten Notizen. Niemand sonst sieht sie.',
  noDossier: 'Noch kein Vorgang. Klicken Sie in der Liste der Krisenunternehmen oder in einem Inserat auf „Folgen“.',
  browse: 'Unternehmen in der Krise ansehen',
  stage: 'Phase', note: 'Private Notizen', save: 'Speichern', remove: 'Entfernen',
  stages: { watch: 'Beobachten', study: 'In Prüfung', contact: 'Kontakt aufgenommen', offer: 'Angebot in Vorbereitung', dropped: 'Verworfen' },
  analysis: 'Kurzanalyse', growth: 'Umsatzentwicklung', margin: 'Nettomarge', noFin: 'Abschlüsse nicht veröffentlicht: beim Verwalter anfragen.',
  offer: 'Übernahmeangebot vorbereiten', open: 'Vorgang öffnen: Planung, Angebot, Unterlagen', notice: 'Amtliche Bekanntmachung', savedListings: 'Gefolgte Inserate',
  benefits: ['Krisenunternehmen und Inseraten folgen', 'Ein Vorgang pro Ziel: Phase, private Notizen, Zahlen auf einen Blick', 'Ein vorausgefülltes Übernahmeangebot vorbereiten', 'Inserate veröffentlichen, Besuche und Anfragen verfolgen'],
  benefitsTitle: 'Was Ihnen das Konto bringt',
};
const es: D = {
  follow: 'Seguir', following: 'Siguiendo', followTitle: 'Añadir a mis expedientes',
  dossiers: 'Mis expedientes', dossiersIntro: 'Las empresas y anuncios que sigue, con su etapa y sus notas privadas. Nadie más las ve.',
  noDossier: 'Ningún expediente. Pulse «Seguir» en la lista de empresas en dificultades o en un anuncio.',
  browse: 'Ver empresas en dificultades',
  stage: 'Etapa', note: 'Notas privadas', save: 'Guardar', remove: 'Quitar',
  stages: { watch: 'En observación', study: 'En estudio', contact: 'Contacto realizado', offer: 'Oferta en preparación', dropped: 'Descartado' },
  analysis: 'Lectura rápida', growth: 'Evolución de la facturación', margin: 'Margen neto', noFin: 'Cuentas no publicadas: solicítelas al administrador concursal.',
  offer: 'Preparar la oferta de adquisición', open: 'Abrir el expediente: previsiones, oferta, documentos', notice: 'Aviso oficial', savedListings: 'Anuncios seguidos',
  benefits: ['Seguir empresas en dificultades y anuncios', 'Un expediente por objetivo: etapa, notas privadas, lectura de cuentas', 'Preparar una oferta de adquisición precumplimentada', 'Publicar sus anuncios y seguir visitas y solicitudes'],
  benefitsTitle: 'Lo que le aporta la cuenta',
};
const it: D = {
  follow: 'Segui', following: 'Seguito', followTitle: 'Aggiungi ai miei dossier',
  dossiers: 'I miei dossier', dossiersIntro: 'Le aziende e gli annunci che segui, con fase e note private. Nessun altro li vede.',
  noDossier: 'Nessun dossier. Clicca «Segui» nell’elenco delle aziende in difficoltà o su un annuncio.',
  browse: 'Vedi le aziende in difficoltà',
  stage: 'Fase', note: 'Note private', save: 'Salva', remove: 'Rimuovi',
  stages: { watch: 'Da monitorare', study: 'In analisi', contact: 'Contatto avviato', offer: 'Offerta in preparazione', dropped: 'Abbandonato' },
  analysis: 'Lettura rapida', growth: 'Andamento del fatturato', margin: 'Margine netto', noFin: 'Bilanci non pubblicati: chiedili al curatore.',
  offer: 'Prepara l’offerta di acquisizione', open: 'Apri il dossier: previsioni, offerta, documenti', notice: 'Avviso ufficiale', savedListings: 'Annunci seguiti',
  benefits: ['Seguire aziende in difficoltà e annunci', 'Un dossier per ogni target: fase, note private, lettura dei bilanci', 'Preparare un’offerta di acquisizione precompilata', 'Pubblicare i tuoi annunci e seguire visite e richieste'],
  benefitsTitle: 'Cosa ti offre l’account',
};
const all: Record<CoreLocale, D> = { fr, en, de, es, it };
export const tf = (l: Locale): D => pick(all, l, 'fav');
export type DFav = D;
