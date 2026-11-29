import type { CoreLocale, Locale } from './i18n';
import { pick } from './packs';

const fr = {
  nav: 'Mon compte',
  title: 'Mon compte',
  meta: 'Créez un compte gratuit pour publier vos annonces et suivre leurs visites.',
  intro: 'Un compte gratuit pour publier vos annonces, suivre leurs visites et les demandes reçues.',
  login: 'Se connecter', register: 'Créer un compte', logout: 'Se déconnecter',
  email: 'E-mail', password: 'Mot de passe', passwordHint: '10 caractères minimum.', name: 'Nom',
  code: "Code d'activation (équipe Seyder uniquement)",
  consent: "J'accepte que mes données soient utilisées pour gérer mon compte.",
  hello: 'Bonjour', myListings: 'Mes annonces', none: "Vous n'avez pas encore d'annonce.", post: 'Publier une annonce',
  colTitle: 'Annonce', colStatus: 'Statut', colViews: 'Visites', colContacts: 'Demandes', colDate: 'Date',
  status: { pending: 'En relecture', published: 'En ligne', rejected: 'Refusée', sold: 'Vendue' } as Record<string, string>,
  admin: 'Back-office',
  errors: { form: 'Vérifiez le nom, l’e-mail et le mot de passe (10 caractères minimum).', code: "Cette adresse est réservée à l'équipe : code d'activation incorrect.", exists: 'Un compte existe déjà avec cette adresse. Connectez-vous.', login: 'E-mail ou mot de passe incorrect.' } as Record<string, string>,
};
export type D8 = typeof fr;
const en: D8 = {
  nav: 'My account', title: 'My account',
  meta: 'Create a free account to post listings and track their visits.',
  intro: 'A free account to post your listings and track visits and enquiries.',
  login: 'Sign in', register: 'Create an account', logout: 'Sign out',
  email: 'Email', password: 'Password', passwordHint: 'At least 10 characters.', name: 'Name',
  code: 'Activation code (Seyder team only)',
  consent: 'I agree to my data being used to manage my account.',
  hello: 'Hello', myListings: 'My listings', none: 'You have no listing yet.', post: 'Post a listing',
  colTitle: 'Listing', colStatus: 'Status', colViews: 'Visits', colContacts: 'Enquiries', colDate: 'Date',
  status: { pending: 'Under review', published: 'Live', rejected: 'Declined', sold: 'Sold' },
  admin: 'Back office',
  errors: { form: 'Check the name, email and password (at least 10 characters).', code: 'This address is reserved for the team: wrong activation code.', exists: 'An account already exists with this address. Please sign in.', login: 'Wrong email or password.' },
};
const de: D8 = {
  nav: 'Mein Konto', title: 'Mein Konto',
  meta: 'Erstellen Sie ein kostenloses Konto, um Inserate zu veröffentlichen und Besuche zu verfolgen.',
  intro: 'Ein kostenloses Konto, um Inserate zu veröffentlichen und Besuche sowie Anfragen zu verfolgen.',
  login: 'Anmelden', register: 'Konto erstellen', logout: 'Abmelden',
  email: 'E-Mail', password: 'Passwort', passwordHint: 'Mindestens 10 Zeichen.', name: 'Name',
  code: 'Aktivierungscode (nur Seyder-Team)',
  consent: 'Ich stimme der Nutzung meiner Daten zur Verwaltung meines Kontos zu.',
  hello: 'Guten Tag', myListings: 'Meine Inserate', none: 'Sie haben noch kein Inserat.', post: 'Inserat veröffentlichen',
  colTitle: 'Inserat', colStatus: 'Status', colViews: 'Besuche', colContacts: 'Anfragen', colDate: 'Datum',
  status: { pending: 'In Prüfung', published: 'Online', rejected: 'Abgelehnt', sold: 'Verkauft' },
  admin: 'Backoffice',
  errors: { form: 'Bitte Name, E-Mail und Passwort prüfen (mindestens 10 Zeichen).', code: 'Diese Adresse ist dem Team vorbehalten: falscher Aktivierungscode.', exists: 'Mit dieser Adresse existiert bereits ein Konto. Bitte anmelden.', login: 'E-Mail oder Passwort falsch.' },
};
const es: D8 = {
  nav: 'Mi cuenta', title: 'Mi cuenta',
  meta: 'Cree una cuenta gratuita para publicar anuncios y seguir sus visitas.',
  intro: 'Una cuenta gratuita para publicar sus anuncios y seguir las visitas y solicitudes.',
  login: 'Iniciar sesión', register: 'Crear una cuenta', logout: 'Cerrar sesión',
  email: 'Correo electrónico', password: 'Contraseña', passwordHint: 'Mínimo 10 caracteres.', name: 'Nombre',
  code: 'Código de activación (solo equipo Seyder)',
  consent: 'Acepto que mis datos se utilicen para gestionar mi cuenta.',
  hello: 'Hola', myListings: 'Mis anuncios', none: 'Todavía no tiene anuncios.', post: 'Publicar un anuncio',
  colTitle: 'Anuncio', colStatus: 'Estado', colViews: 'Visitas', colContacts: 'Solicitudes', colDate: 'Fecha',
  status: { pending: 'En revisión', published: 'En línea', rejected: 'Rechazado', sold: 'Vendido' },
  admin: 'Administración',
  errors: { form: 'Revise el nombre, el correo y la contraseña (mínimo 10 caracteres).', code: 'Esta dirección está reservada al equipo: código de activación incorrecto.', exists: 'Ya existe una cuenta con esta dirección. Inicie sesión.', login: 'Correo o contraseña incorrectos.' },
};
const it: D8 = {
  nav: 'Il mio account', title: 'Il mio account',
  meta: 'Crea un account gratuito per pubblicare annunci e seguirne le visite.',
  intro: 'Un account gratuito per pubblicare i tuoi annunci e seguire visite e richieste.',
  login: 'Accedi', register: 'Crea un account', logout: 'Esci',
  email: 'E-mail', password: 'Password', passwordHint: 'Almeno 10 caratteri.', name: 'Nome',
  code: 'Codice di attivazione (solo team Seyder)',
  consent: 'Acconsento all’uso dei miei dati per gestire il mio account.',
  hello: 'Ciao', myListings: 'I miei annunci', none: 'Non hai ancora annunci.', post: 'Pubblica un annuncio',
  colTitle: 'Annuncio', colStatus: 'Stato', colViews: 'Visite', colContacts: 'Richieste', colDate: 'Data',
  status: { pending: 'In revisione', published: 'Online', rejected: 'Rifiutato', sold: 'Venduto' },
  admin: 'Back office',
  errors: { form: 'Controlla nome, e-mail e password (almeno 10 caratteri).', code: 'Questo indirizzo è riservato al team: codice di attivazione errato.', exists: 'Esiste già un account con questo indirizzo. Accedi.', login: 'E-mail o password errati.' },
};
const all: Record<CoreLocale, D8> = { fr, en, de, es, it };
export const t8 = (locale: Locale): D8 => pick(all, locale, 'dict8');
