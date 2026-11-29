import { coreLocales, extraLocales } from './i18n';
import type { CoreLocale, Locale } from './i18n';
import { pick } from './packs';

export type Doc = { title: string; meta: string; updated: string; sections: [string, string[]][] };
const C = 'contact@seyder-partners.com';
const WHO = 'SEYDER PARTNERS, SAS, 57 boulevard Pereire, 75017 Paris, France';

const PRIVACY_CORE: Record<CoreLocale, Doc> = {
  fr: {
    title: 'Confidentialité',
    meta: 'Politique de confidentialité de Seyder Deal : données collectées, finalités, durées de conservation, droits RGPD, données publiques réutilisées et demande de retrait.',
    updated: 'Dernière mise à jour : 28 novembre 2026',
    sections: [
      ['Responsable du traitement', [`${WHO}. Contact pour toute question ou demande : ${C}.`]],
      ['Données que vous nous confiez', [
        "Dépôt d'annonce : nom et e-mail du déposant, contenu de l'annonce. Le nom et l'e-mail ne sont jamais affichés publiquement.",
        'Demande de contact sur une annonce : nom, e-mail, message.',
        'Simulateur de valorisation : e-mail, nom si vous le donnez, chiffres saisis et résultat.',
        'Alerte e-mail : adresse e-mail, secteur et département choisis.',
        'Dossiers confidentiels et dépôt en masse : coordonnées et informations saisies dans le formulaire.',
        "Les autres simulateurs (financement, LBO, droits d'enregistrement, plus-value) calculent dans votre navigateur : aucun chiffre n'est transmis ni conservé.",
      ]],
      ['Finalités et bases légales', [
        'Publier et modérer les annonces, mettre en relation acheteurs et vendeurs : mesures précontractuelles prises à votre demande.',
        'Envoyer le résultat du simulateur et les alertes : votre consentement, que vous pouvez retirer à tout moment.',
        "Vous recontacter au sujet d'une cession ou d'une acquisition lorsque vous l'avez demandé : votre consentement.",
        'Sécurité du site et prévention des abus : intérêt légitime.',
      ]],
      ['Durées de conservation', [
        'Demandes de contact et résultats de simulateur : 3 ans, puis suppression automatique.',
        "Alertes e-mail : jusqu'à votre désinscription (lien dans chaque e-mail). Une alerte non confirmée est supprimée après 30 jours.",
        "Annonces : pendant leur publication. Les coordonnées du déposant d'une annonce refusée ou vendue sont effacées après 3 ans.",
      ]],
      ['Destinataires', [
        "Les données sont lues par l'équipe de Seyder Partners. Elles ne sont ni vendues ni louées.",
        "Sous-traitants : l'hébergeur du site (voir les mentions légales) et, le cas échéant, le prestataire d'envoi d'e-mails.",
      ]],
      ['Cookies et mesure d\'audience', [
        "Le site ne dépose aucun cookie publicitaire. La mesure d'audience utilise Google Analytics (Google Ireland Ltd), uniquement si vous l'acceptez dans le bandeau affiché à votre première visite ; en cas de refus, rien n'est chargé ni transmis à Google. Vous pouvez revenir sur votre choix en effaçant les données du site dans votre navigateur.",
        "Une préférence d'affichage (fermeture d'un message) peut être enregistrée dans votre navigateur. Un cookie technique existe pour l'espace d'administration uniquement.",
        "L'hébergeur conserve des journaux techniques (adresse IP, date, page) à des fins de sécurité.",
      ]],
      ['Données publiques réutilisées', [
        'Prix de cession : annonces de ventes publiées au BODACC (DILA, Licence Ouverte 2.0). Nous ne lisons ni ne conservons les noms des personnes.',
        "Entreprises en procédure collective : avis du BODACC et registres officiels de Lettonie (CC0) et d'Estonie (CC BY 4.0). Seules des personnes morales sont affichées. Les entrepreneurs individuels sont exclus.",
        'Les sociétés françaises sont retirées six mois après la publication de leur avis, ou dès la clôture de la procédure.',
        `Demande de retrait : le représentant d'une société listée peut demander son retrait à ${C}. La société est retirée et n'est plus réimportée. Réponse au plus tard dans un délai d'un mois.`,
      ]],
      ['Vos droits', [
        `Vous disposez d'un droit d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité, et vous pouvez retirer votre consentement à tout moment. Écrivez à ${C}.`,
        'Vous pouvez introduire une réclamation auprès de la CNIL (cnil.fr).',
      ]],
    ],
  },
  en: {
    title: 'Privacy',
    meta: 'Seyder Deal privacy policy: data collected, purposes, retention periods, GDPR rights, reused public data and removal requests.',
    updated: 'Last updated: 28 November 2026',
    sections: [
      ['Data controller', [`${WHO}. Contact for any question or request: ${C}.`]],
      ['Data you give us', [
        'Posting a listing: name and e-mail of the person posting, listing content. Name and e-mail are never shown publicly.',
        'Enquiry on a listing: name, e-mail, message.',
        'Valuation calculator: e-mail, name if you give it, figures entered and result.',
        'E-mail alert: e-mail address, chosen sector and area.',
        'Confidential deals and bulk upload: contact details and information entered in the form.',
        'The other calculators (financing, LBO, French duties and tax) run in your browser: no figure is sent or stored.',
      ]],
      ['Purposes and legal bases', [
        'Publishing and moderating listings, putting buyers and sellers in touch: steps taken at your request before a contract.',
        'Sending the calculator result and alerts: your consent, which you can withdraw at any time.',
        'Contacting you about a sale or acquisition when you asked for it: your consent.',
        'Site security and abuse prevention: legitimate interest.',
      ]],
      ['Retention', [
        'Enquiries and calculator results: 3 years, then automatic deletion.',
        'E-mail alerts: until you unsubscribe (link in every e-mail). An unconfirmed alert is deleted after 30 days.',
        'Listings: while published. Contact details for a rejected or sold listing are erased after 3 years.',
      ]],
      ['Recipients', [
        'Data is read by the Seyder Partners team. It is neither sold nor rented.',
        'Processors: the site host (see the legal notice) and, where applicable, the e-mail delivery provider.',
      ]],
      ['Cookies and analytics', [
        'The site sets no advertising cookie. Traffic is measured with Google Analytics (Google Ireland Ltd), only if you accept it in the banner shown on your first visit; if you decline, nothing is loaded or sent to Google. You can change your choice by clearing the site data in your browser.',
        'A display preference (closing a message) may be stored in your browser. A technical cookie exists for the admin area only.',
        'The host keeps technical logs (IP address, date, page) for security purposes.',
      ]],
      ['Reused public data', [
        'Sale prices: sale notices published in the French official bulletin BODACC (DILA, Licence Ouverte 2.0). We neither read nor keep the names of individuals.',
        'Companies in insolvency: BODACC notices and the official registers of Latvia (CC0) and Estonia (CC BY 4.0). Only legal entities are shown. Sole traders are excluded.',
        'French companies are removed six months after their notice, or as soon as the proceedings are closed.',
        `Removal request: the representative of a listed company can ask for its removal at ${C}. The company is removed and is not imported again. We reply within one month at the latest.`,
      ]],
      ['Your rights', [
        `You have the right of access, rectification, erasure, objection, restriction and portability, and you can withdraw consent at any time. Write to ${C}.`,
        'You can lodge a complaint with the French authority CNIL (cnil.fr) or with the data protection authority of your country.',
      ]],
    ],
  },
  de: {
    title: 'Datenschutz',
    meta: 'Datenschutzerklärung von Seyder Deal: erhobene Daten, Zwecke, Speicherdauer, DSGVO-Rechte, weiterverwendete öffentliche Daten und Löschanfragen.',
    updated: 'Letzte Aktualisierung: 28. November 2026',
    sections: [
      ['Verantwortlicher', [`${WHO}. Kontakt für Fragen und Anträge: ${C}.`]],
      ['Daten, die Sie uns geben', [
        'Inserat: Name und E-Mail des Inserenten, Inhalt des Inserats. Name und E-Mail werden nie öffentlich angezeigt.',
        'Anfrage zu einem Inserat: Name, E-Mail, Nachricht.',
        'Unternehmenswert-Rechner: E-Mail, Name falls angegeben, eingegebene Zahlen und Ergebnis.',
        'E-Mail-Benachrichtigung: E-Mail-Adresse, gewählte Branche und Region.',
        'Vertrauliche Mandate und Sammel-Upload: Kontaktdaten und im Formular eingegebene Angaben.',
        'Die übrigen Rechner (Finanzierung, LBO) rechnen in Ihrem Browser: Es werden keine Zahlen übertragen oder gespeichert.',
      ]],
      ['Zwecke und Rechtsgrundlagen', [
        'Veröffentlichung und Prüfung von Inseraten, Kontakt zwischen Käufern und Verkäufern: vorvertragliche Maßnahmen auf Ihre Anfrage.',
        'Versand des Rechenergebnisses und der Benachrichtigungen: Ihre Einwilligung, jederzeit widerrufbar.',
        'Kontaktaufnahme zu einem Verkauf oder Kauf, wenn Sie dies gewünscht haben: Ihre Einwilligung.',
        'Sicherheit der Website und Missbrauchsschutz: berechtigtes Interesse.',
      ]],
      ['Speicherdauer', [
        'Anfragen und Rechenergebnisse: 3 Jahre, danach automatische Löschung.',
        'E-Mail-Benachrichtigungen: bis zur Abmeldung (Link in jeder E-Mail). Nicht bestätigte Benachrichtigungen werden nach 30 Tagen gelöscht.',
        'Inserate: während der Veröffentlichung. Kontaktdaten zu abgelehnten oder verkauften Inseraten werden nach 3 Jahren gelöscht.',
      ]],
      ['Empfänger', [
        'Die Daten werden vom Team von Seyder Partners gelesen. Sie werden weder verkauft noch vermietet.',
        'Auftragsverarbeiter: der Hoster der Website (siehe Impressum) und gegebenenfalls der E-Mail-Versanddienst.',
      ]],
      ['Cookies und Reichweitenmessung', [
        'Die Website setzt keine Werbe-Cookies. Die Reichweite wird mit Google Analytics (Google Ireland Ltd) gemessen, nur wenn Sie im Banner beim ersten Besuch einwilligen; bei Ablehnung wird nichts geladen oder an Google übermittelt. Sie können Ihre Wahl ändern, indem Sie die Websitedaten in Ihrem Browser löschen.',
        'Eine Anzeigeeinstellung (Schließen eines Hinweises) kann in Ihrem Browser gespeichert werden. Ein technisches Cookie gibt es nur für den Administrationsbereich.',
        'Der Hoster speichert technische Protokolle (IP-Adresse, Datum, Seite) zu Sicherheitszwecken.',
      ]],
      ['Weiterverwendete öffentliche Daten', [
        'Verkaufspreise: im französischen Amtsblatt BODACC veröffentlichte Verkaufsanzeigen (DILA, Licence Ouverte 2.0). Namen natürlicher Personen lesen und speichern wir nicht.',
        'Unternehmen in Insolvenz: BODACC-Bekanntmachungen sowie die amtlichen Register Lettlands (CC0) und Estlands (CC BY 4.0). Angezeigt werden nur juristische Personen. Einzelunternehmer sind ausgeschlossen.',
        'Französische Gesellschaften werden sechs Monate nach der Bekanntmachung oder mit Abschluss des Verfahrens entfernt.',
        `Löschanfrage: Der Vertreter einer gelisteten Gesellschaft kann die Entfernung unter ${C} verlangen. Die Gesellschaft wird entfernt und nicht erneut importiert. Antwort spätestens binnen eines Monats.`,
      ]],
      ['Ihre Rechte', [
        `Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Widerspruch, Einschränkung und Datenübertragbarkeit und können Ihre Einwilligung jederzeit widerrufen. Schreiben Sie an ${C}.`,
        'Sie können Beschwerde bei der französischen Behörde CNIL (cnil.fr) oder bei der Datenschutzbehörde Ihres Landes einlegen.',
      ]],
    ],
  },
  es: {
    title: 'Privacidad',
    meta: 'Política de privacidad de Seyder Deal: datos recogidos, finalidades, plazos de conservación, derechos RGPD, datos públicos reutilizados y solicitudes de retirada.',
    updated: 'Última actualización: 28 de noviembre de 2026',
    sections: [
      ['Responsable del tratamiento', [`${WHO}. Contacto para cualquier pregunta o solicitud: ${C}.`]],
      ['Datos que nos facilita', [
        'Publicación de un anuncio: nombre y correo de quien lo publica, contenido del anuncio. El nombre y el correo nunca se muestran públicamente.',
        'Solicitud de contacto sobre un anuncio: nombre, correo, mensaje.',
        'Simulador de valoración: correo, nombre si lo indica, cifras introducidas y resultado.',
        'Alerta por correo: dirección de correo, sector y zona elegidos.',
        'Operaciones confidenciales y carga masiva: datos de contacto e información introducida en el formulario.',
        'Las demás calculadoras (financiación, LBO) calculan en su navegador: no se transmite ni se conserva ninguna cifra.',
      ]],
      ['Finalidades y bases jurídicas', [
        'Publicar y moderar los anuncios, poner en contacto a compradores y vendedores: medidas precontractuales a petición suya.',
        'Enviar el resultado del simulador y las alertas: su consentimiento, que puede retirar en cualquier momento.',
        'Contactarle sobre una venta o una adquisición cuando lo ha solicitado: su consentimiento.',
        'Seguridad del sitio y prevención de abusos: interés legítimo.',
      ]],
      ['Plazos de conservación', [
        'Solicitudes de contacto y resultados del simulador: 3 años, después supresión automática.',
        'Alertas por correo: hasta que se dé de baja (enlace en cada correo). Una alerta no confirmada se suprime a los 30 días.',
        'Anuncios: mientras están publicados. Los datos de contacto de un anuncio rechazado o vendido se borran a los 3 años.',
      ]],
      ['Destinatarios', [
        'Los datos son leídos por el equipo de Seyder Partners. No se venden ni se alquilan.',
        'Encargados: el proveedor de alojamiento (véase el aviso legal) y, en su caso, el proveedor de envío de correos.',
      ]],
      ['Cookies y medición de audiencia', [
        'El sitio no instala cookies publicitarias. La audiencia se mide con Google Analytics (Google Ireland Ltd), solo si usted lo acepta en el banner mostrado en su primera visita; si lo rechaza, no se carga ni se envía nada a Google. Puede cambiar su elección borrando los datos del sitio en su navegador.',
        'Puede guardarse en su navegador una preferencia de visualización (cierre de un mensaje). Solo existe una cookie técnica para el área de administración.',
        'El proveedor de alojamiento conserva registros técnicos (dirección IP, fecha, página) con fines de seguridad.',
      ]],
      ['Datos públicos reutilizados', [
        'Precios de venta: anuncios de ventas publicados en el boletín oficial francés BODACC (DILA, Licence Ouverte 2.0). No leemos ni conservamos nombres de personas.',
        'Empresas en concurso: avisos del BODACC y registros oficiales de Letonia (CC0) y Estonia (CC BY 4.0). Solo se muestran personas jurídicas. Los empresarios individuales quedan excluidos.',
        'Las sociedades francesas se retiran seis meses después de su aviso, o al cierre del procedimiento.',
        `Solicitud de retirada: el representante de una sociedad listada puede pedir su retirada en ${C}. La sociedad se retira y no vuelve a importarse. Respuesta en el plazo máximo de un mes.`,
      ]],
      ['Sus derechos', [
        `Tiene derecho de acceso, rectificación, supresión, oposición, limitación y portabilidad, y puede retirar su consentimiento en cualquier momento. Escriba a ${C}.`,
        'Puede presentar una reclamación ante la autoridad francesa CNIL (cnil.fr) o ante la autoridad de protección de datos de su país.',
      ]],
    ],
  },
  it: {
    title: 'Privacy',
    meta: 'Informativa privacy di Seyder Deal: dati raccolti, finalità, tempi di conservazione, diritti GDPR, dati pubblici riutilizzati e richieste di rimozione.',
    updated: 'Ultimo aggiornamento: 28 novembre 2026',
    sections: [
      ['Titolare del trattamento', [`${WHO}. Contatto per domande e richieste: ${C}.`]],
      ['Dati che ci fornisci', [
        "Pubblicazione di un annuncio: nome ed e-mail di chi pubblica, contenuto dell'annuncio. Nome ed e-mail non sono mai mostrati pubblicamente.",
        'Richiesta di contatto su un annuncio: nome, e-mail, messaggio.',
        'Simulatore di valutazione: e-mail, nome se indicato, cifre inserite e risultato.',
        'Avviso e-mail: indirizzo e-mail, settore e zona scelti.',
        'Operazioni riservate e caricamento massivo: recapiti e informazioni inserite nel modulo.',
        'Gli altri calcolatori (finanziamento, LBO) calcolano nel tuo browser: nessuna cifra viene trasmessa o conservata.',
      ]],
      ['Finalità e basi giuridiche', [
        'Pubblicare e moderare gli annunci, mettere in contatto acquirenti e venditori: misure precontrattuali su tua richiesta.',
        'Inviare il risultato del simulatore e gli avvisi: il tuo consenso, revocabile in ogni momento.',
        "Ricontattarti per una cessione o un'acquisizione quando lo hai chiesto: il tuo consenso.",
        'Sicurezza del sito e prevenzione degli abusi: interesse legittimo.',
      ]],
      ['Tempi di conservazione', [
        'Richieste di contatto e risultati del simulatore: 3 anni, poi cancellazione automatica.',
        'Avvisi e-mail: fino alla disiscrizione (link in ogni e-mail). Un avviso non confermato è cancellato dopo 30 giorni.',
        'Annunci: per la durata della pubblicazione. I recapiti di un annuncio rifiutato o venduto sono cancellati dopo 3 anni.',
      ]],
      ['Destinatari', [
        'I dati sono letti dal team di Seyder Partners. Non sono venduti né affittati.',
        "Responsabili del trattamento: l'hosting del sito (vedi note legali) e, se del caso, il fornitore di invio e-mail.",
      ]],
      ['Cookie e statistiche', [
        'Il sito non installa cookie pubblicitari. Il traffico è misurato con Google Analytics (Google Ireland Ltd), solo se lo accetti nel banner mostrato alla prima visita; in caso di rifiuto nulla viene caricato né inviato a Google. Puoi cambiare la tua scelta cancellando i dati del sito nel browser.',
        "Una preferenza di visualizzazione (chiusura di un messaggio) può essere salvata nel tuo browser. Esiste un cookie tecnico solo per l'area di amministrazione.",
        "L'hosting conserva registri tecnici (indirizzo IP, data, pagina) per finalità di sicurezza.",
      ]],
      ['Dati pubblici riutilizzati', [
        'Prezzi di vendita: annunci di vendita pubblicati nel bollettino ufficiale francese BODACC (DILA, Licence Ouverte 2.0). Non leggiamo né conserviamo nomi di persone.',
        'Aziende in procedura concorsuale: avvisi del BODACC e registri ufficiali di Lettonia (CC0) ed Estonia (CC BY 4.0). Sono mostrate solo persone giuridiche. Gli imprenditori individuali sono esclusi.',
        'Le società francesi sono rimosse sei mesi dopo il loro avviso, o alla chiusura della procedura.',
        `Richiesta di rimozione: il rappresentante di una società elencata può chiederne la rimozione a ${C}. La società viene rimossa e non è più importata. Risposta al più tardi entro un mese.`,
      ]],
      ['I tuoi diritti', [
        `Hai diritto di accesso, rettifica, cancellazione, opposizione, limitazione e portabilità, e puoi revocare il consenso in ogni momento. Scrivi a ${C}.`,
        "Puoi presentare reclamo all'autorità francese CNIL (cnil.fr) o all'autorità per la protezione dei dati del tuo paese.",
      ]],
    ],
  },
};

export const PRIVACY = Object.fromEntries([...coreLocales, ...extraLocales].map((l) => [l, pick(PRIVACY_CORE, l, 'privacy')])) as Record<Locale, Doc>;
