import type { Locale } from './i18n';

const fr = {
  filters: { all: 'Tous', sector: 'Secteur', dept: 'Département', kind: 'Procédure', staff: 'Effectif', staff10: '10 salariés et plus', staff50: '50 salariés et plus', accounts: 'Comptes publiés uniquement', submit: 'Filtrer', reset: 'Réinitialiser' },
  results: (n: number) => `${n.toLocaleString('fr')} société${n > 1 ? 's' : ''}`,
  accounts: 'Comptes publiés',
  revenue: 'CA',
  net: 'Résultat',
  noAccounts: 'non publiés',
  prev: 'Précédent', next: 'Suivant',
  alert: { title: 'Recevoir les nouvelles procédures par e-mail', intro: 'Alerte gratuite, un e-mail par jour au maximum, désinscription en un clic.', email: 'Votre e-mail', anySector: 'Tous les secteurs', anyDept: 'Toute la France', consent: "J'accepte de recevoir cette alerte par e-mail.", submit: "Créer l'alerte", pending: 'Alerte enregistrée. Confirmez-la en cliquant sur le lien reçu par e-mail.', ok: 'Alerte confirmée.', off: 'Alerte supprimée.', error: "Vérifiez l'adresse e-mail et cochez la case.", confirmSubject: 'Confirmez votre alerte Seyder Deal', confirmBody: 'Cliquez sur ce lien pour activer votre alerte sur les entreprises en procédure collective :', digestSubject: (n: number) => `${n} nouvelle${n > 1 ? 's' : ''} société${n > 1 ? 's' : ''} en procédure`, unsub: 'Se désinscrire :' },
  nav: 'Reprises à la barre',
  title: 'Entreprises en redressement ou en liquidation à reprendre en France',
  description: 'Sociétés françaises en redressement judiciaire, sauvegarde ou liquidation, d\'après les avis officiels du BODACC. Mise à jour quotidienne, par département.',
  intro: 'Ces sociétés font l\'objet d\'une procédure collective publiée au BODACC au cours des six derniers mois. Une offre de reprise se dépose auprès de l\'administrateur ou du mandataire judiciaire désigné par le tribunal.',
  warn: 'Une procédure ouverte ne signifie pas que l\'entreprise est à vendre. Seyder Deal n\'est mandaté par aucune de ces sociétés et ne garantit pas l\'état de la procédure : l\'avis officiel fait foi.',
  kinds: { rj: 'Redressement judiciaire', sv: 'Sauvegarde', lj: 'Liquidation judiciaire' },
  kpi: 'sociétés en procédure',
  updated: 'dernier avis',
  operating: 'En activité sous procédure : redressements et sauvegardes récents',
  byDept: 'Par département',
  company: 'Société',
  procedure: 'Procédure',
  court: 'Tribunal',
  staff: 'Effectif',
  date: 'Avis du',
  notice: 'Avis officiel',
  deptTitle: (d: string) => `Entreprises en redressement ou liquidation : ${d}`,
  deptDescription: (d: string, n: number) => `${n} sociétés en redressement judiciaire, sauvegarde ou liquidation dans le département ${d}, d'après les avis officiels du BODACC.`,
  all: 'Tous les départements',
  source: 'Sources : BODACC (DILA) et API Recherche d\'entreprises (données Sirene, Insee), Licence Ouverte 2.0. Seules les personnes morales sont affichées. Pour une demande de retrait : contact@seyder-partners.com.',
  empty: 'Les données sont en cours d\'import. Revenez dans quelques minutes.',
  cta: 'Vous étudiez une reprise de plus de 5 M€ ? Parlons-en',
  staffLabels: { none: 'non renseigné', s0: '0', s1: '1 à 2', s3: '3 à 5', s6: '6 à 9', s10: '10 à 19', s20: '20 à 49', s50: '50 à 99', s100: '100 à 249', s250: '250 et plus' },
};
type D5 = typeof fr;

const en: D5 = {
  filters: { all: 'All', sector: 'Sector', dept: 'Department', kind: 'Proceedings', staff: 'Staff', staff10: '10 employees or more', staff50: '50 employees or more', accounts: 'Published accounts only', submit: 'Filter', reset: 'Reset' },
  results: (n) => `${n.toLocaleString('en')} compan${n > 1 ? 'ies' : 'y'}`,
  accounts: 'Published accounts',
  revenue: 'Revenue',
  net: 'Net result',
  noAccounts: 'not published',
  prev: 'Previous', next: 'Next',
  alert: { title: 'Get new proceedings by email', intro: 'Free alert, one email a day at most, unsubscribe in one click.', email: 'Your email', anySector: 'All sectors', anyDept: 'All of France', consent: 'I agree to receive this alert by email.', submit: 'Create the alert', pending: 'Alert saved. Confirm it with the link we just emailed you.', ok: 'Alert confirmed.', off: 'Alert removed.', error: 'Check the email address and tick the box.', confirmSubject: 'Confirm your Seyder Deal alert', confirmBody: 'Click this link to activate your alert on companies in insolvency proceedings:', digestSubject: (n) => `${n} new compan${n > 1 ? 'ies' : 'y'} in proceedings`, unsub: 'Unsubscribe:' },
  nav: 'Distressed businesses',
  title: 'French companies in insolvency proceedings open to takeover offers',
  description: 'French companies in receivership, safeguard or liquidation, from official BODACC notices. Updated daily, by department.',
  intro: 'These companies entered insolvency proceedings published in BODACC, the French official gazette, within the last six months. Takeover offers are filed with the court-appointed administrator or liquidator.',
  warn: 'Open proceedings do not mean the business is for sale. Seyder Deal is not mandated by any of these companies and does not guarantee the status of the proceedings: the official notice prevails.',
  kinds: { rj: 'Receivership (redressement judiciaire)', sv: 'Safeguard (sauvegarde)', lj: 'Liquidation' },
  kpi: 'companies in proceedings',
  updated: 'latest notice',
  operating: 'Still trading under court protection: recent receiverships and safeguards',
  byDept: 'By department',
  company: 'Company',
  procedure: 'Proceedings',
  court: 'Court',
  staff: 'Staff',
  date: 'Notice date',
  notice: 'Official notice',
  deptTitle: (d) => `Companies in receivership or liquidation: ${d}`,
  deptDescription: (d, n) => `${n} companies in receivership, safeguard or liquidation in ${d}, from official BODACC notices.`,
  all: 'All departments',
  source: 'Sources: BODACC (DILA) and the French government company search API (Sirene data, Insee), Licence Ouverte 2.0. Only legal entities are shown. Removal requests: contact@seyder-partners.com.',
  empty: 'Data is being imported. Please come back in a few minutes.',
  cta: 'Looking at a takeover above €5M? Talk to us',
  staffLabels: { none: 'not stated', s0: '0', s1: '1 to 2', s3: '3 to 5', s6: '6 to 9', s10: '10 to 19', s20: '20 to 49', s50: '50 to 99', s100: '100 to 249', s250: '250 or more' },
};

const de: D5 = {
  filters: { all: 'Alle', sector: 'Branche', dept: 'Département', kind: 'Verfahren', staff: 'Mitarbeiter', staff10: '10 Mitarbeiter und mehr', staff50: '50 Mitarbeiter und mehr', accounts: 'Nur mit veröffentlichten Abschlüssen', submit: 'Filtern', reset: 'Zurücksetzen' },
  results: (n) => `${n.toLocaleString('de')} Gesellschaft${n > 1 ? 'en' : ''}`,
  accounts: 'Veröffentlichte Abschlüsse',
  revenue: 'Umsatz',
  net: 'Ergebnis',
  noAccounts: 'nicht veröffentlicht',
  prev: 'Zurück', next: 'Weiter',
  alert: { title: 'Neue Verfahren per E-Mail erhalten', intro: 'Kostenloser Alarm, höchstens eine E-Mail pro Tag, Abmeldung mit einem Klick.', email: 'Ihre E-Mail', anySector: 'Alle Branchen', anyDept: 'Ganz Frankreich', consent: 'Ich möchte diesen Alarm per E-Mail erhalten.', submit: 'Alarm anlegen', pending: 'Alarm gespeichert. Bitte bestätigen Sie ihn über den Link in der E-Mail.', ok: 'Alarm bestätigt.', off: 'Alarm gelöscht.', error: 'Bitte E-Mail-Adresse prüfen und das Kästchen ankreuzen.', confirmSubject: 'Bestätigen Sie Ihren Seyder-Deal-Alarm', confirmBody: 'Klicken Sie auf diesen Link, um Ihren Alarm zu Unternehmen im Insolvenzverfahren zu aktivieren:', digestSubject: (n) => `${n} neue Gesellschaft${n > 1 ? 'en' : ''} im Verfahren`, unsub: 'Abmelden:' },
  nav: 'Insolvenzen',
  title: 'Französische Unternehmen im Insolvenzverfahren, offen für Übernahmeangebote',
  description: 'Französische Gesellschaften in Sanierung, Schutzverfahren oder Liquidation laut amtlichen BODACC-Bekanntmachungen. Täglich aktualisiert, nach Département.',
  intro: 'Für diese Gesellschaften wurde in den letzten sechs Monaten ein Insolvenzverfahren im französischen Amtsblatt BODACC veröffentlicht. Übernahmeangebote werden beim gerichtlich bestellten Verwalter eingereicht.',
  warn: 'Ein eröffnetes Verfahren bedeutet nicht, dass das Unternehmen zum Verkauf steht. Seyder Deal ist von keiner dieser Gesellschaften beauftragt und übernimmt keine Gewähr für den Verfahrensstand: Maßgeblich ist die amtliche Bekanntmachung.',
  kinds: { rj: 'Sanierungsverfahren (redressement judiciaire)', sv: 'Schutzverfahren (sauvegarde)', lj: 'Liquidation' },
  kpi: 'Gesellschaften im Verfahren',
  updated: 'letzte Bekanntmachung',
  operating: 'Weiter in Betrieb unter gerichtlichem Schutz: neue Sanierungs- und Schutzverfahren',
  byDept: 'Nach Département',
  company: 'Gesellschaft',
  procedure: 'Verfahren',
  court: 'Gericht',
  staff: 'Mitarbeiter',
  date: 'Bekanntmachung vom',
  notice: 'Amtliche Bekanntmachung',
  deptTitle: (d) => `Unternehmen in Sanierung oder Liquidation: ${d}`,
  deptDescription: (d, n) => `${n} Gesellschaften in Sanierung, Schutzverfahren oder Liquidation im Département ${d}, laut amtlichen BODACC-Bekanntmachungen.`,
  all: 'Alle Départements',
  source: 'Quellen: BODACC (DILA) und die staatliche Unternehmenssuche (Sirene-Daten, Insee), Licence Ouverte 2.0. Angezeigt werden nur juristische Personen. Löschanfragen: contact@seyder-partners.com.',
  empty: 'Die Daten werden gerade importiert. Bitte in einigen Minuten erneut versuchen.',
  cta: 'Sie prüfen eine Übernahme über 5 Mio. €? Sprechen Sie uns an',
  staffLabels: { none: 'keine Angabe', s0: '0', s1: '1 bis 2', s3: '3 bis 5', s6: '6 bis 9', s10: '10 bis 19', s20: '20 bis 49', s50: '50 bis 99', s100: '100 bis 249', s250: '250 und mehr' },
};

const es: D5 = {
  filters: { all: 'Todos', sector: 'Sector', dept: 'Departamento', kind: 'Procedimiento', staff: 'Plantilla', staff10: '10 empleados o más', staff50: '50 empleados o más', accounts: 'Solo con cuentas publicadas', submit: 'Filtrar', reset: 'Restablecer' },
  results: (n) => `${n.toLocaleString('es')} sociedad${n > 1 ? 'es' : ''}`,
  accounts: 'Cuentas publicadas',
  revenue: 'Facturación',
  net: 'Resultado',
  noAccounts: 'no publicadas',
  prev: 'Anterior', next: 'Siguiente',
  alert: { title: 'Recibir los nuevos procedimientos por correo', intro: 'Alerta gratuita, un correo al día como máximo, baja en un clic.', email: 'Su correo electrónico', anySector: 'Todos los sectores', anyDept: 'Toda Francia', consent: 'Acepto recibir esta alerta por correo.', submit: 'Crear la alerta', pending: 'Alerta guardada. Confírmela con el enlace que le hemos enviado.', ok: 'Alerta confirmada.', off: 'Alerta eliminada.', error: 'Revise el correo y marque la casilla.', confirmSubject: 'Confirme su alerta de Seyder Deal', confirmBody: 'Haga clic en este enlace para activar su alerta sobre empresas en concurso:', digestSubject: (n) => `${n} nueva${n > 1 ? 's' : ''} sociedad${n > 1 ? 'es' : ''} en procedimiento`, unsub: 'Darse de baja:' },
  nav: 'Empresas en concurso',
  title: 'Empresas francesas en concurso abiertas a ofertas de adquisición',
  description: 'Sociedades francesas en reorganización judicial, salvaguarda o liquidación según los anuncios oficiales del BODACC. Actualización diaria, por departamento.',
  intro: 'Estas sociedades son objeto de un procedimiento concursal publicado en el BODACC, el boletín oficial francés, en los últimos seis meses. Las ofertas de adquisición se presentan ante el administrador designado por el tribunal.',
  warn: 'Un procedimiento abierto no significa que la empresa esté en venta. Seyder Deal no tiene mandato de ninguna de estas sociedades y no garantiza el estado del procedimiento: prevalece el anuncio oficial.',
  kinds: { rj: 'Reorganización judicial (redressement judiciaire)', sv: 'Salvaguarda (sauvegarde)', lj: 'Liquidación' },
  kpi: 'sociedades en procedimiento',
  updated: 'último anuncio',
  operating: 'En actividad bajo protección judicial: reorganizaciones y salvaguardas recientes',
  byDept: 'Por departamento',
  company: 'Sociedad',
  procedure: 'Procedimiento',
  court: 'Tribunal',
  staff: 'Plantilla',
  date: 'Anuncio del',
  notice: 'Anuncio oficial',
  deptTitle: (d) => `Empresas en reorganización o liquidación: ${d}`,
  deptDescription: (d, n) => `${n} sociedades en reorganización judicial, salvaguarda o liquidación en ${d}, según los anuncios oficiales del BODACC.`,
  all: 'Todos los departamentos',
  source: 'Fuentes: BODACC (DILA) y la API pública de búsqueda de empresas (datos Sirene, Insee), Licence Ouverte 2.0. Solo se muestran personas jurídicas. Solicitudes de retirada: contact@seyder-partners.com.',
  empty: 'Los datos se están importando. Vuelva en unos minutos.',
  cta: '¿Estudia una adquisición de más de 5 M€? Hablemos',
  staffLabels: { none: 'no indicado', s0: '0', s1: '1 a 2', s3: '3 a 5', s6: '6 a 9', s10: '10 a 19', s20: '20 a 49', s50: '50 a 99', s100: '100 a 249', s250: '250 o más' },
};

const it: D5 = {
  filters: { all: 'Tutti', sector: 'Settore', dept: 'Dipartimento', kind: 'Procedura', staff: 'Organico', staff10: '10 dipendenti e oltre', staff50: '50 dipendenti e oltre', accounts: 'Solo con bilanci pubblicati', submit: 'Filtra', reset: 'Azzera' },
  results: (n) => `${n.toLocaleString('it')} società`,
  accounts: 'Bilanci pubblicati',
  revenue: 'Fatturato',
  net: 'Risultato',
  noAccounts: 'non pubblicati',
  prev: 'Precedente', next: 'Successivo',
  alert: { title: 'Ricevere le nuove procedure via e-mail', intro: 'Avviso gratuito, al massimo una e-mail al giorno, disiscrizione con un clic.', email: 'La tua e-mail', anySector: 'Tutti i settori', anyDept: 'Tutta la Francia', consent: 'Accetto di ricevere questo avviso via e-mail.', submit: 'Crea avviso', pending: 'Avviso salvato. Confermalo con il link ricevuto via e-mail.', ok: 'Avviso confermato.', off: 'Avviso eliminato.', error: "Controlla l'indirizzo e-mail e spunta la casella.", confirmSubject: 'Conferma il tuo avviso Seyder Deal', confirmBody: 'Clicca su questo link per attivare il tuo avviso sulle aziende in procedura concorsuale:', digestSubject: (n) => `${n} nuov${n > 1 ? 'e' : 'a'} società in procedura`, unsub: 'Disiscriviti:' },
  nav: 'Aziende in crisi',
  title: 'Aziende francesi in procedura concorsuale aperte a offerte di acquisizione',
  description: 'Società francesi in risanamento giudiziario, salvaguardia o liquidazione secondo gli avvisi ufficiali del BODACC. Aggiornamento quotidiano, per dipartimento.',
  intro: 'Queste società sono oggetto di una procedura concorsuale pubblicata nel BODACC, il bollettino ufficiale francese, negli ultimi sei mesi. Le offerte di acquisizione si presentano all\'amministratore nominato dal tribunale.',
  warn: 'Una procedura aperta non significa che l\'azienda sia in vendita. Seyder Deal non ha mandato da nessuna di queste società e non garantisce lo stato della procedura: fa fede l\'avviso ufficiale.',
  kinds: { rj: 'Risanamento giudiziario (redressement judiciaire)', sv: 'Salvaguardia (sauvegarde)', lj: 'Liquidazione' },
  kpi: 'società in procedura',
  updated: 'ultimo avviso',
  operating: 'In attività sotto tutela giudiziaria: risanamenti e salvaguardie recenti',
  byDept: 'Per dipartimento',
  company: 'Società',
  procedure: 'Procedura',
  court: 'Tribunale',
  staff: 'Organico',
  date: 'Avviso del',
  notice: 'Avviso ufficiale',
  deptTitle: (d) => `Aziende in risanamento o liquidazione: ${d}`,
  deptDescription: (d, n) => `${n} società in risanamento giudiziario, salvaguardia o liquidazione in ${d}, secondo gli avvisi ufficiali del BODACC.`,
  all: 'Tutti i dipartimenti',
  source: 'Fonti: BODACC (DILA) e API pubblica di ricerca imprese (dati Sirene, Insee), Licence Ouverte 2.0. Sono mostrate solo le persone giuridiche. Richieste di rimozione: contact@seyder-partners.com.',
  empty: 'I dati sono in fase di importazione. Riprova tra qualche minuto.',
  cta: 'State valutando un\'acquisizione oltre 5 M€? Parliamone',
  staffLabels: { none: 'non indicato', s0: '0', s1: '1-2', s3: '3-5', s6: '6-9', s10: '10-19', s20: '20-49', s50: '50-99', s100: '100-249', s250: '250 e oltre' },
};

const all: Record<Locale, D5> = { fr, en, de, es, it };
export function t5(locale: Locale): D5 {
  return all[locale];
}

const STAFF: Record<string, keyof D5['staffLabels']> = { NN: 's0', '00': 's0', '01': 's1', '02': 's3', '03': 's6', '11': 's10', '12': 's20', '21': 's50', '22': 's100', '31': 's100', '32': 's250', '41': 's250', '42': 's250', '51': 's250', '52': 's250', '53': 's250' };
export function staffLabel(code: string | null, locale: Locale): string {
  return all[locale].staffLabels[STAFF[code || ''] || 'none'];
}

import { SITE_URL, isLocale, href as _href } from './i18n';

/** Corps du mail d'alerte : texte brut, une société par bloc, lien vers l'avis officiel. */
export function alertDigest(localeRaw: string, rows: { name: string; kind: 'rj' | 'sv' | 'lj'; city: string | null; dept: string | null; pub_date: string; url: string | null }[], token: string): { subject: string; text: string } {
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const d = all[locale];
  const lines = rows.map((r) => `${r.name}\n${d.kinds[r.kind]} · ${r.city || ''}${r.dept ? ` (${r.dept})` : ''} · ${r.pub_date}\n${r.url || ''}`);
  const text = `${lines.join('\n\n')}\n\n${SITE_URL}${_href(locale, 'distressed')}\n\n${d.warn}\n\n${d.alert.unsub} ${SITE_URL}/api/alerts?u=${token}`;
  return { subject: `Seyder Deal : ${d.alert.digestSubject(rows.length)}`, text };
}
