import type { Locale } from './i18n';

type Home = {
  eyebrow: string; headNum: (n: string) => string; headRest: string; headFallback: string; sub: string;
  cta1: string; cta2: string; checks: [string, string, string];
  tProc: string; tPrices: string; tCountries: string; tTools: string;
  searchPh: string; search: string;
  doors: [string, string][]; // titre, texte : reprendre, vendre, à la barre
  recent: string; recentAll: string; tools: string; toolsAll: string;
};

export const HOME: Record<Locale, Home> = {
  fr: {
    eyebrow: 'Acheter et vendre une entreprise en Europe',
    headNum: (n) => `${n} entreprises`, headRest: 'en difficulté, suivies chaque jour.', headFallback: 'Le marché européen des petites entreprises à reprendre',
    sub: "Sociétés en procédure collective d'après les registres officiels, prix de cession réellement payés, annonces gratuites sous 5 M€. Tout est consultable sans créer de compte.",
    cta1: 'Explorer les reprises', cta2: 'Déposer une annonce',
    checks: ['Gratuit, sans commission', 'Sources officielles citées', 'Alertes par e-mail'],
    tProc: 'sociétés en procédure collective', tPrices: 'prix de cession réels', tCountries: 'pays couverts', tTools: 'simulateurs gratuits',
    searchPh: 'Activité, ville ou nom de société : mode, restaurant, Lyon...', search: 'Rechercher',
    doors: [['Reprendre une entreprise', 'Annonces, reprises à la barre et alertes par secteur.'], ['Vendre mon entreprise', 'Estimation en deux minutes, annonce gratuite et anonyme.'], ['Connaître les prix', 'Les prix réellement payés, par secteur et par département.']],
    recent: 'Entrées récemment en procédure', recentAll: 'Voir toutes les sociétés', tools: 'Simulateurs', toolsAll: 'Tous les simulateurs',
  },
  en: {
    eyebrow: 'Buy and sell a business in Europe',
    headNum: (n) => `${n} companies`, headRest: 'in insolvency, tracked daily.', headFallback: 'The European marketplace for small business acquisitions',
    sub: 'Companies in insolvency from official registers, prices actually paid, free listings under €5M. Everything can be browsed without an account.',
    cta1: 'Explore distressed businesses', cta2: 'Post a listing',
    checks: ['Free, no commission', 'Official sources cited', 'E-mail alerts'],
    tProc: 'companies in insolvency', tPrices: 'real sale prices', tCountries: 'countries covered', tTools: 'free calculators',
    searchPh: 'Activity, city or company name: restaurant, transport, Lyon...', search: 'Search',
    doors: [['Buy a business', 'Listings, distressed takeovers and alerts by sector.'], ['Sell my business', 'Two-minute estimate, free and anonymous listing.'], ['Know the prices', 'Prices actually paid, by sector and area.']],
    recent: 'Recently entered proceedings', recentAll: 'See all companies', tools: 'Calculators', toolsAll: 'All calculators',
  },
  de: {
    eyebrow: 'Unternehmen in Europa kaufen und verkaufen',
    headNum: (n) => `${n} Unternehmen`, headRest: 'in Insolvenz, täglich aktualisiert.', headFallback: 'Der europäische Marktplatz für kleine Unternehmen',
    sub: 'Unternehmen in Insolvenz aus amtlichen Registern, tatsächlich gezahlte Kaufpreise, kostenlose Inserate unter 5 Mio. €. Alles ohne Konto einsehbar.',
    cta1: 'Insolvenzen ansehen', cta2: 'Inserat aufgeben',
    checks: ['Kostenlos, ohne Provision', 'Amtliche Quellen genannt', 'E-Mail-Benachrichtigungen'],
    tProc: 'Unternehmen in Insolvenz', tPrices: 'echte Verkaufspreise', tCountries: 'Länder abgedeckt', tTools: 'kostenlose Rechner',
    searchPh: 'Tätigkeit, Stadt oder Firmenname: restaurant, transport, Lyon...', search: 'Suchen',
    doors: [['Unternehmen kaufen', 'Inserate, Übernahmen aus der Insolvenz und Benachrichtigungen.'], ['Mein Unternehmen verkaufen', 'Schätzung in zwei Minuten, kostenloses anonymes Inserat.'], ['Preise kennen', 'Tatsächlich gezahlte Preise nach Branche und Region.']],
    recent: 'Neu im Verfahren', recentAll: 'Alle Unternehmen ansehen', tools: 'Rechner', toolsAll: 'Alle Rechner',
  },
  es: {
    eyebrow: 'Comprar y vender una empresa en Europa',
    headNum: (n) => `${n} empresas`, headRest: 'en concurso, actualizadas a diario.', headFallback: 'El mercado europeo de pequeñas empresas en venta',
    sub: 'Empresas en concurso según los registros oficiales, precios realmente pagados, anuncios gratuitos de menos de 5 M€. Todo se consulta sin crear cuenta.',
    cta1: 'Explorar empresas en concurso', cta2: 'Publicar un anuncio',
    checks: ['Gratis, sin comisión', 'Fuentes oficiales citadas', 'Alertas por correo'],
    tProc: 'empresas en concurso', tPrices: 'precios de venta reales', tCountries: 'países cubiertos', tTools: 'calculadoras gratuitas',
    searchPh: 'Actividad, ciudad o nombre: restaurant, transport, Lyon...', search: 'Buscar',
    doors: [['Comprar una empresa', 'Anuncios, empresas en concurso y alertas por sector.'], ['Vender mi empresa', 'Estimación en dos minutos, anuncio gratuito y anónimo.'], ['Conocer los precios', 'Precios realmente pagados, por sector y zona.']],
    recent: 'Entradas recientes en procedimiento', recentAll: 'Ver todas las empresas', tools: 'Calculadoras', toolsAll: 'Todas las calculadoras',
  },
  it: {
    eyebrow: "Comprare e vendere un'azienda in Europa",
    headNum: (n) => `${n} aziende`, headRest: 'in procedura, aggiornate ogni giorno.', headFallback: 'Il mercato europeo delle piccole aziende in vendita',
    sub: 'Aziende in procedura secondo i registri ufficiali, prezzi realmente pagati, annunci gratuiti sotto i 5 M€. Tutto consultabile senza creare un account.',
    cta1: 'Esplora le aziende in crisi', cta2: 'Pubblica un annuncio',
    checks: ['Gratis, senza commissioni', 'Fonti ufficiali citate', 'Avvisi e-mail'],
    tProc: 'aziende in procedura', tPrices: 'prezzi di vendita reali', tCountries: 'paesi coperti', tTools: 'calcolatori gratuiti',
    searchPh: 'Attività, città o nome: restaurant, transport, Lyon...', search: 'Cerca',
    doors: [["Comprare un'azienda", 'Annunci, aziende in crisi e avvisi per settore.'], ['Vendere la mia azienda', 'Stima in due minuti, annuncio gratuito e anonimo.'], ['Conoscere i prezzi', 'Prezzi realmente pagati, per settore e zona.']],
    recent: 'Entrate di recente in procedura', recentAll: 'Vedi tutte le aziende', tools: 'Calcolatori', toolsAll: 'Tutti i calcolatori',
  },
};
