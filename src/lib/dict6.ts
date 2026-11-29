import { coreLocales, extraLocales } from './i18n';
import type { CoreLocale, Locale } from './i18n';
import { pick } from './packs';

type Fin = {
  title: string; meta: string; intro: string;
  price: string; equity: string; vendor: string; rate: string; years: string; ebitda: string;
  debt: string; annuity: string; monthly: string; interest: string; equityShare: string; leverage: string; coverage: string;
  ok: string; tight: string; weak: string; note: string;
  faq: [string, string][];
};
type Lbo = {
  title: string; meta: string; intro: string;
  price: string; ebitda: string; equity: string; vendor: string; rate: string; growth: string; capex: string; tax: string; exit: string;
  debt0: string; entry: string; leverage: string; year: string; fcf: string; debtEnd: string; ev: string; exitEquity: string; mom: string; irr: string; how: string;
  faq: [string, string][];
};
type Base = {
  lbo: Lbo;
  nav: string; hubTitle: string; hubMeta: string; hubIntro: string; open: string;
  valTitle: string; valText: string; disclaimer: string; faqTitle: string; howTitle: string; sources: string; checked: string;
  fin: Fin;
};

type QA = [string, string][];
type Extra = { faq: QA; src: QA } & Record<string, string | QA>;

const fr = {
  lbo: { title: "Simulateur de LBO : dette, remboursement et rendement de l'apport", meta: "Simulez un LBO sur 5 ans : dette senior, crédit-vendeur, remboursement par la trésorerie, valeur de sortie, multiple et TRI de votre apport. Gratuit.", intro: "Un LBO finance le rachat par la dette, remboursée avec la trésorerie de la cible. Le simulateur projette cinq ans et calcule ce que devient votre apport.", price: "Prix d'acquisition (€)", ebitda: "EBE actuel (€)", equity: "Apport en fonds propres (€)", vendor: "Crédit-vendeur (€)", rate: "Taux de la dette senior (%)", growth: "Croissance annuelle de l'EBE (%)", capex: "Investissements (% de l'EBE)", tax: "Taux d'impôt sur les sociétés (%)", exit: "Multiple d'EBE à la sortie", debt0: "Dette senior à l'entrée", entry: "Multiple d'entrée", leverage: "Dette senior / EBE", year: "Année", fcf: "Trésorerie disponible", debtEnd: "Dette restante", ev: "Valeur d'entreprise à 5 ans", exitEquity: "Valeur de vos titres à 5 ans", mom: "Multiple de l'apport", irr: "TRI annuel", how: "Chaque année : EBE projeté, moins investissements, impôt et intérêts. Toute la trésorerie disponible rembourse la dette senior. À cinq ans, la valeur d'entreprise est l'EBE multiplié par le multiple de sortie ; on en retire la dette restante et le crédit-vendeur, on ajoute la trésorerie accumulée. L'impôt est calculé sans tenir compte des amortissements ni de l'intégration fiscale : c'est une simplification. Le taux d'impôt de 25 % proposé par défaut est le taux normal français.", faq: [["Qu'est-ce qu'un LBO ?", "Un rachat d'entreprise financé en grande partie par la dette, portée par une société holding et remboursée avec les bénéfices de la société rachetée."], ["Quel niveau de dette est raisonnable ?", "Il dépend de la régularité des résultats. Plus l'EBE est stable et prévisible, plus la dette acceptable par les banques est élevée. Testez un scénario de croissance nulle : si la dette ne baisse pas, le montage est trop tendu."], ["D'où vient le rendement d'un LBO ?", "De trois sources : le remboursement de la dette, la croissance de l'EBE et l'écart entre multiple d'entrée et multiple de sortie. Un simulateur prudent garde le même multiple à l'entrée et à la sortie."]] },
  nav: 'Simulateurs',
  hubTitle: 'Simulateurs gratuits pour acheter ou vendre une entreprise',
  hubMeta: "Simulateurs gratuits : valorisation, frais de cession de fonds de commerce, droits d'enregistrement, plus-value de cession, financement de reprise.",
  hubIntro: "Des calculs immédiats, sans inscription, fondés sur les barèmes officiels en vigueur. Chaque simulateur indique sa formule et ses sources.",
  open: 'Ouvrir le simulateur',
  valTitle: "Valorisation d'entreprise",
  valText: "Fourchette de valeur par la méthode du multiple d'EBE, dette nette déduite.",
  disclaimer: "Résultat indicatif, qui ne remplace pas le conseil d'un avocat, d'un notaire ou d'un expert-comptable.",
  faqTitle: 'Questions fréquentes',
  howTitle: 'Comment le calcul est fait',
  sources: 'Sources officielles',
  checked: 'Barèmes vérifiés le 28 novembre 2026.',
  fin: {
    title: "Simulateur de financement de reprise d'entreprise",
    meta: "Calculez la dette, l'annuité et le poids du remboursement sur l'EBE pour racheter une entreprise, avec ou sans crédit-vendeur. Gratuit, immédiat.",
    intro: "Indiquez le prix, votre apport et l'EBE de la cible : le simulateur calcule l'emprunt nécessaire, l'annuité et la marge de sécurité du remboursement.",
    price: 'Prix de cession (€)', equity: 'Apport personnel (€)', vendor: 'Crédit-vendeur (€)', rate: "Taux d'intérêt annuel (%)", years: 'Durée du prêt (années)', ebitda: 'EBE annuel de la cible (€)',
    debt: 'Emprunt bancaire', annuity: 'Annuité', monthly: 'Mensualité', interest: 'Coût total des intérêts', equityShare: 'Apport en % du prix', leverage: 'Dette / EBE', coverage: 'EBE / annuité',
    ok: "L'EBE couvre l'annuité avec une marge confortable.", tight: "Marge étroite : un mauvais exercice suffit à tendre la trésorerie.", weak: "L'EBE ne couvre pas assez l'annuité : il faut plus d'apport, un prix plus bas ou une durée plus longue.",
    note: "Repères Seyder Deal : confortable au-dessus de 1,5 fois, étroit entre 1,2 et 1,5, insuffisant en dessous. Chaque banque applique sa propre grille. Le remboursement du crédit-vendeur n'est pas inclus dans l'annuité.",
    faq: [
      ["Peut-on racheter une entreprise sans apport ?", "C'est rare. Les banques demandent presque toujours un apport, que l'on peut compléter par un prêt d'honneur, un crédit-vendeur ou l'entrée d'un investisseur. Sans aucun apport, le dossier repose entièrement sur la capacité de remboursement de la cible, ce que peu de prêteurs acceptent."],
      ["Qu'est-ce qu'un crédit-vendeur ?", "Le cédant accepte qu'une partie du prix lui soit payée plus tard, selon un échéancier prévu dans l'acte. Il réduit l'emprunt bancaire et montre que le vendeur croit à la continuité de son affaire."],
      ["Pourquoi comparer l'annuité à l'EBE ?", "L'EBE est la ressource qui sert à rembourser. Il faut encore en déduire l'impôt sur les sociétés, les investissements et la variation du besoin en fonds de roulement : une couverture de 1 ne suffit donc jamais."],
    ],
  },
  fonds: {
    title: 'Frais de cession de fonds de commerce : simulateur des droits d\'enregistrement',
    meta: "Calculez les droits d'enregistrement d'une cession de fonds de commerce : barème 2026 par tranches (0 %, 3 %, 5 %), minimum de 25 €, abattement de 500 000 €.",
    intro: "Saisissez le prix du fonds, hors marchandises neuves : le simulateur applique le barème par tranches de l'article 719 du code général des impôts.",
    price: 'Prix du fonds hors marchandises neuves (€)', family: 'Cession à un salarié ou à un proche (abattement de 500 000 €, sous conditions)',
    t1: "Jusqu'à 23 000 € : 0 %", t2: 'De 23 000 € à 200 000 € : 3 %', t3: 'Au-delà de 200 000 € : 5 %', total: "Droits d'enregistrement", rate: 'Soit en % du prix',
    how: "Les droits se calculent par tranches sur le prix du fonds augmenté des charges : 0 % jusqu'à 23 000 €, 3 % de 23 000 € à 200 000 €, 5 % au-delà. Le minimum de perception est de 25 €. Les marchandises neuves ne sont pas soumises à ces droits. L'acquéreur paie en principe, sauf clause contraire dans l'acte. S'ajoutent les honoraires de rédaction, l'annonce légale et la publication au BODACC, qui ne sont pas calculés ici.",
    faq: [
      ["Qui paie les droits d'enregistrement d'un fonds de commerce ?", "L'acquéreur, sauf si l'acte prévoit que le cédant en prend tout ou partie à sa charge."],
      ["Qu'est-ce que l'abattement de 500 000 € ?", "Il s'applique à la cession à un salarié en CDI à temps plein depuis au moins deux ans, à un apprenti, ou à un proche (conjoint, partenaire de PACS, ascendants, descendants, frères et sœurs). Le cédant doit détenir le fonds depuis plus de deux ans et le repreneur l'exploiter et le diriger pendant cinq ans."],
      ["Existe-t-il un taux réduit ?", "Oui, dans certaines zones (France ruralités revitalisation notamment) : pour la fraction comprise entre 23 000 € et 107 000 €, le taux passe de 3 % à 1 % si le repreneur s'engage à exploiter le fonds pendant cinq ans. Ce cas n'est pas calculé ici."],
    ],
    src: [['impots.gouv.fr : cession de fonds de commerce', 'https://www.impots.gouv.fr/professionnel/cession-de-fonds-de-commerce'], ['BOFiP : droits sur les cessions de fonds de commerce', 'https://bofip.impots.gouv.fr/bofip/2656-PGP.html']],
  },
  shares: {
    title: "Droits d'enregistrement d'une cession de parts sociales ou d'actions : simulateur",
    meta: "Calculez les droits d'enregistrement d'une cession de titres : 0,1 % pour les actions (SAS, SA), 3 % après abattement pour les parts sociales (SARL), 5 % en immobilier.",
    intro: "Le taux dépend de la forme de la société : actions, parts sociales ou société à prépondérance immobilière.",
    kind: 'Titres cédés', actions: 'Actions (SAS, SA) : 0,1 %', parts: 'Parts sociales (SARL, SNC) : 3 %', immo: 'Société à prépondérance immobilière : 5 %',
    price: 'Prix de cession (€)', sold: 'Nombre de parts cédées', totalParts: 'Nombre total de parts de la société',
    allowance: 'Abattement', base: 'Base taxable', total: "Droits d'enregistrement",
    how: "Actions : 0,1 % du prix. Parts sociales : 3 % du prix après un abattement égal à 23 000 € multiplié par le nombre de parts cédées et divisé par le nombre total de parts. Sociétés à prépondérance immobilière : 5 % du prix. Le minimum de perception est de 25 €. Les droits sont payés par l'acquéreur, sauf convention contraire.",
    faq: [
      ["Pourquoi une SAS coûte-t-elle moins cher à céder qu'une SARL ?", "Parce que les actions supportent un droit de 0,1 %, contre 3 % pour les parts sociales après abattement. Sur un prix de 500 000 € pour 100 % des titres, cela fait 500 € contre 14 310 €."],
      ["Comment se calcule l'abattement sur les parts sociales ?", "23 000 € pour 100 % du capital, au prorata des parts cédées. Pour 45 parts sur 150, l'abattement est de 6 900 €."],
      ["Dans quel délai faut-il enregistrer la cession ?", "Dans le mois qui suit l'acte, auprès du service de l'enregistrement, avec le formulaire 2759 lorsque la cession n'est pas constatée par un acte."],
    ],
    src: [['BOFiP : tarif des droits sur les cessions de droits sociaux', 'https://bofip.impots.gouv.fr/bofip/3262-PGP.html'], ['Code général des impôts, article 726', 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044978804']],
  },
  gain: {
    title: "Plus-value de cession d'entreprise : simulateur d'impôt (flat tax 2026)",
    meta: "Calculez l'impôt sur la plus-value de cession de vos actions ou parts sociales : flat tax à 31,4 % en 2026, abattement de 500 000 € du dirigeant partant à la retraite.",
    intro: "Pour un particulier qui vend les titres de sa société : impôt au prélèvement forfaitaire unique, avec ou sans abattement de départ à la retraite.",
    price: 'Prix de cession des titres (€)', cost: "Prix d'acquisition ou de souscription (€)", retirement: 'Dirigeant partant à la retraite (abattement de 500 000 €, sous conditions)',
    gain: 'Plus-value', ir: 'Impôt sur le revenu (12,8 %)', social: 'Prélèvements sociaux (18,6 %)', total: 'Impôt total', net: 'Net après impôt', rate: "Taux effectif sur la plus-value",
    how: "Depuis le 1er janvier 2026, le prélèvement forfaitaire unique est de 31,4 % : 12,8 % d'impôt sur le revenu et 18,6 % de prélèvements sociaux. L'abattement fixe de 500 000 € du dirigeant partant à la retraite réduit la base de l'impôt sur le revenu, pas celle des prélèvements sociaux. Il s'applique aux cessions réalisées jusqu'au 31 décembre 2031. Ne sont pas calculés ici : l'option pour le barème progressif, la contribution exceptionnelle sur les hauts revenus, l'apport-cession et la cession par une holding.",
    faq: [
      ["Quel est le taux de la flat tax sur une cession d'entreprise en 2026 ?", "31,4 % de la plus-value : 12,8 % d'impôt sur le revenu et 18,6 % de prélèvements sociaux. Il était de 30 % jusqu'en 2025."],
      ["Quelles sont les conditions de l'abattement de 500 000 € ?", "En résumé : société soumise à l'impôt sur les sociétés, titres détenus depuis au moins un an, fonction de direction exercée pendant cinq ans, détention d'au moins 25 % des droits, cession de l'intégralité des titres, départ à la retraite dans les deux ans. Les conditions complètes figurent à l'article 150-0 D ter du code général des impôts."],
      ["Et si une holding vend les titres ?", "La plus-value relève alors de l'impôt sur les sociétés, avec le régime des titres de participation lorsque ses conditions sont réunies. Ce cas n'est pas traité par ce simulateur."],
    ],
    src: [['impots.gouv.fr : imposition des plus-values mobilières', 'https://www.impots.gouv.fr/particulier/questions/jai-realise-une-plus-value-mobiliere-comment-est-elle-imposee'], ['impots.gouv.fr : dirigeant partant à la retraite', 'https://www.impots.gouv.fr/professionnel/questions/dirigeant-de-societe-je-cede-mes-parts-pour-partir-en-retraite-puis-je']],
  },
} satisfies Base & Record<'fonds' | 'shares' | 'gain', Extra>;

const en: Base = {
  lbo: { title: "LBO calculator: debt, repayment and return on your equity", meta: "Model a 5-year leveraged buyout: senior debt, vendor finance, cash sweep, exit value, money multiple and IRR on your equity. Free.", intro: "An LBO funds the purchase with debt repaid from the target's cash flow. The calculator projects five years and shows what your equity becomes.", price: "Purchase price (€)", ebitda: "Current EBITDA (€)", equity: "Equity invested (€)", vendor: "Vendor finance (€)", rate: "Senior debt rate (%)", growth: "Yearly EBITDA growth (%)", capex: "Capital expenditure (% of EBITDA)", tax: "Corporate tax rate (%)", exit: "Exit EBITDA multiple", debt0: "Senior debt at entry", entry: "Entry multiple", leverage: "Senior debt / EBITDA", year: "Year", fcf: "Free cash flow", debtEnd: "Debt outstanding", ev: "Enterprise value in year 5", exitEquity: "Value of your shares in year 5", mom: "Money multiple", irr: "Yearly IRR", how: "Each year: projected EBITDA, less capital expenditure, tax and interest. All free cash repays senior debt. In year five, enterprise value is EBITDA times the exit multiple; remaining debt and vendor finance are deducted and accumulated cash is added. Tax ignores depreciation: this is a simplification. Set the tax rate that applies in your country.", faq: [["What is an LBO?", "The purchase of a company funded largely with debt, held by a holding company and repaid from the profits of the company acquired."], ["How much debt is reasonable?", "It depends on how steady earnings are. The more stable EBITDA is, the more debt lenders accept. Test a zero-growth case: if debt does not fall, the structure is too tight."], ["Where does an LBO return come from?", "From three sources: debt repayment, EBITDA growth, and the gap between entry and exit multiples. A prudent model keeps the same multiple at entry and exit."]] },
  nav: 'Calculators',
  hubTitle: 'Free calculators for buying or selling a business',
  hubMeta: 'Free calculators: business valuation and acquisition financing. Instant results, formulas shown.',
  hubIntro: 'Instant results, no sign-up. Each calculator shows its formula.',
  open: 'Open the calculator',
  valTitle: 'Business valuation', valText: 'Value range using the EBITDA multiple method, net debt deducted.',
  disclaimer: 'Indicative result. It does not replace advice from a lawyer or an accountant.',
  faqTitle: 'Frequently asked questions', howTitle: 'How it is calculated', sources: 'Official sources', checked: '',
  fin: {
    title: 'Business acquisition loan calculator',
    meta: 'Work out the loan, yearly repayment and debt cover needed to buy a business, with or without vendor finance. Free and instant.',
    intro: 'Enter the price, your equity and the target EBITDA: the calculator gives the loan needed, the yearly repayment and the safety margin.',
    price: 'Purchase price (€)', equity: 'Your equity (€)', vendor: 'Vendor finance (€)', rate: 'Yearly interest rate (%)', years: 'Loan term (years)', ebitda: 'Target yearly EBITDA (€)',
    debt: 'Bank loan', annuity: 'Yearly repayment', monthly: 'Monthly repayment', interest: 'Total interest cost', equityShare: 'Equity as % of price', leverage: 'Debt / EBITDA', coverage: 'EBITDA / repayment',
    ok: 'EBITDA covers the repayment with a comfortable margin.', tight: 'Thin margin: one weak year would strain cash.', weak: 'EBITDA does not cover the repayment well enough: more equity, a lower price or a longer term is needed.',
    note: 'Seyder Deal benchmarks: comfortable above 1.5x, thin between 1.2x and 1.5x, insufficient below. Each bank applies its own rules. Vendor finance repayments are not included.',
    faq: [
      ['Can you buy a business with no money down?', 'Rarely. Lenders almost always ask for equity, which can be topped up with vendor finance or an investor. With no equity at all, the case rests entirely on the target cash flow, which few lenders accept.'],
      ['What is vendor finance?', 'The seller agrees to be paid part of the price later, on a schedule set in the sale agreement. It lowers the bank loan and shows the seller trusts the business to keep performing.'],
      ['Why compare the repayment with EBITDA?', 'EBITDA is the resource that repays the loan. Tax, capital expenditure and working capital still come out of it, so a cover of 1x is never enough.'],
    ],
  },
};

const de: Base = {
  lbo: { title: "LBO-Rechner: Kredit, Tilgung und Rendite auf das Eigenkapital", meta: "Simulieren Sie einen LBO über 5 Jahre: Bankkredit, Verkäuferdarlehen, Tilgung aus dem Cashflow, Exit-Wert, Multiple und IRR auf Ihr Eigenkapital. Kostenlos.", intro: "Beim LBO wird der Kauf überwiegend mit Kredit finanziert, der aus dem Cashflow des Zielunternehmens getilgt wird. Der Rechner projiziert fünf Jahre.", price: "Kaufpreis (€)", ebitda: "Aktuelles EBITDA (€)", equity: "Eigenkapital (€)", vendor: "Verkäuferdarlehen (€)", rate: "Zinssatz Bankkredit (%)", growth: "EBITDA-Wachstum pro Jahr (%)", capex: "Investitionen (% des EBITDA)", tax: "Steuersatz (%)", exit: "EBITDA-Multiple beim Exit", debt0: "Bankkredit zu Beginn", entry: "Einstiegs-Multiple", leverage: "Bankkredit / EBITDA", year: "Jahr", fcf: "Freier Cashflow", debtEnd: "Restschuld", ev: "Unternehmenswert nach 5 Jahren", exitEquity: "Wert Ihrer Anteile nach 5 Jahren", mom: "Multiple auf das Eigenkapital", irr: "IRR pro Jahr", how: "Jedes Jahr: geplantes EBITDA abzüglich Investitionen, Steuern und Zinsen. Der gesamte freie Cashflow tilgt den Bankkredit. Nach fünf Jahren ergibt EBITDA mal Exit-Multiple den Unternehmenswert; Restschuld und Verkäuferdarlehen werden abgezogen, angesammelte Liquidität addiert. Die Steuer wird ohne Abschreibungen gerechnet: eine Vereinfachung. Tragen Sie den für Ihr Land geltenden Steuersatz ein.", faq: [["Was ist ein LBO?", "Der Kauf eines Unternehmens, der überwiegend mit Kredit finanziert wird. Den Kredit hält eine Holding, getilgt wird aus den Gewinnen des gekauften Unternehmens."], ["Wie viel Kredit ist vertretbar?", "Das hängt von der Stabilität der Erträge ab. Je stabiler das EBITDA, desto mehr Kredit akzeptieren Banken. Testen Sie ein Szenario ohne Wachstum: Sinkt die Schuld nicht, ist die Struktur zu eng."], ["Woher kommt die Rendite eines LBO?", "Aus drei Quellen: Tilgung, EBITDA-Wachstum und dem Abstand zwischen Einstiegs- und Exit-Multiple. Ein vorsichtiges Modell rechnet mit demselben Multiple."]] },
  nav: 'Rechner',
  hubTitle: 'Kostenlose Rechner für Unternehmenskauf und Unternehmensverkauf',
  hubMeta: 'Kostenlose Rechner: Unternehmenswert berechnen und Finanzierung eines Unternehmenskaufs. Sofortiges Ergebnis, Formel offengelegt.',
  hubIntro: 'Sofortiges Ergebnis, ohne Anmeldung. Jeder Rechner zeigt seine Formel.',
  open: 'Rechner öffnen',
  valTitle: 'Unternehmenswert berechnen', valText: 'Wertspanne nach dem EBITDA-Multiple-Verfahren, abzüglich Nettoverschuldung.',
  disclaimer: 'Unverbindliches Ergebnis. Es ersetzt keine Beratung durch Anwalt oder Steuerberater.',
  faqTitle: 'Häufige Fragen', howTitle: 'So wird gerechnet', sources: 'Offizielle Quellen', checked: '',
  fin: {
    title: 'Unternehmenskauf finanzieren: Rechner für Kredit und Kapitaldienst',
    meta: 'Berechnen Sie Kreditbedarf, jährliche Rate und Kapitaldienstdeckung für einen Unternehmenskauf, mit oder ohne Verkäuferdarlehen. Kostenlos und sofort.',
    intro: 'Kaufpreis, Eigenkapital und EBITDA des Zielunternehmens eingeben: Der Rechner zeigt Kreditbedarf, jährliche Rate und Sicherheitsmarge.',
    price: 'Kaufpreis (€)', equity: 'Eigenkapital (€)', vendor: 'Verkäuferdarlehen (€)', rate: 'Zinssatz pro Jahr (%)', years: 'Laufzeit (Jahre)', ebitda: 'Jährliches EBITDA des Zielunternehmens (€)',
    debt: 'Bankkredit', annuity: 'Jährliche Rate', monthly: 'Monatliche Rate', interest: 'Zinskosten gesamt', equityShare: 'Eigenkapital in % des Kaufpreises', leverage: 'Kredit / EBITDA', coverage: 'EBITDA / Rate',
    ok: 'Das EBITDA deckt die Rate mit komfortablem Abstand.', tight: 'Knappe Marge: Ein schwaches Jahr belastet die Liquidität.', weak: 'Das EBITDA deckt die Rate nicht ausreichend: mehr Eigenkapital, ein niedrigerer Preis oder eine längere Laufzeit sind nötig.',
    note: 'Richtwerte von Seyder Deal: komfortabel über 1,5, knapp zwischen 1,2 und 1,5, unzureichend darunter. Jede Bank wendet eigene Kriterien an. Die Tilgung des Verkäuferdarlehens ist nicht enthalten.',
    faq: [
      ['Kann man ein Unternehmen ohne Eigenkapital kaufen?', 'Selten. Banken verlangen fast immer Eigenkapital, das sich durch ein Verkäuferdarlehen oder einen Investor ergänzen lässt. Ganz ohne Eigenkapital hängt alles am Cashflow des Zielunternehmens, was nur wenige Kreditgeber akzeptieren.'],
      ['Was ist ein Verkäuferdarlehen?', 'Der Verkäufer stundet einen Teil des Kaufpreises nach einem im Kaufvertrag festgelegten Plan. Das senkt den Bankkredit und zeigt, dass der Verkäufer an die Zukunft des Betriebs glaubt.'],
      ['Warum die Rate mit dem EBITDA vergleichen?', 'Aus dem EBITDA wird der Kredit bedient. Steuern, Investitionen und Betriebskapital gehen noch davon ab, deshalb reicht eine Deckung von 1 nie aus.'],
    ],
  },
};

const es: Base = {
  lbo: { title: "Simulador de LBO: deuda, amortización y rentabilidad de su aportación", meta: "Simule un LBO a 5 años: deuda sénior, pago aplazado al vendedor, amortización con la caja, valor de salida, múltiplo y TIR de su aportación. Gratis.", intro: "Un LBO financia la compra con deuda que se devuelve con la caja de la empresa adquirida. El simulador proyecta cinco años.", price: "Precio de compra (€)", ebitda: "EBITDA actual (€)", equity: "Aportación de capital (€)", vendor: "Pago aplazado al vendedor (€)", rate: "Tipo de la deuda sénior (%)", growth: "Crecimiento anual del EBITDA (%)", capex: "Inversiones (% del EBITDA)", tax: "Tipo del impuesto de sociedades (%)", exit: "Múltiplo de EBITDA a la salida", debt0: "Deuda sénior inicial", entry: "Múltiplo de entrada", leverage: "Deuda sénior / EBITDA", year: "Año", fcf: "Caja disponible", debtEnd: "Deuda pendiente", ev: "Valor de empresa en el año 5", exitEquity: "Valor de sus participaciones en el año 5", mom: "Múltiplo de la aportación", irr: "TIR anual", how: "Cada año: EBITDA previsto menos inversiones, impuestos e intereses. Toda la caja disponible amortiza la deuda sénior. En el año cinco, el valor de empresa es el EBITDA por el múltiplo de salida; se restan la deuda pendiente y el pago aplazado y se suma la caja acumulada. El impuesto se calcula sin amortizaciones: es una simplificación. Indique el tipo aplicable en su país.", faq: [["¿Qué es un LBO?", "La compra de una empresa financiada en gran parte con deuda, que asume una sociedad holding y se devuelve con los beneficios de la empresa comprada."], ["¿Cuánta deuda es razonable?", "Depende de la estabilidad de los resultados. Cuanto más estable es el EBITDA, más deuda aceptan los bancos. Pruebe un escenario sin crecimiento: si la deuda no baja, la estructura es demasiado ajustada."], ["¿De dónde viene la rentabilidad de un LBO?", "De tres fuentes: la amortización de la deuda, el crecimiento del EBITDA y la diferencia entre el múltiplo de entrada y el de salida. Un modelo prudente mantiene el mismo múltiplo."]] },
  nav: 'Calculadoras',
  hubTitle: 'Calculadoras gratuitas para comprar o vender una empresa',
  hubMeta: 'Calculadoras gratuitas: valoración de empresas y financiación de la compra. Resultado inmediato, fórmula a la vista.',
  hubIntro: 'Resultado inmediato, sin registro. Cada calculadora muestra su fórmula.',
  open: 'Abrir la calculadora',
  valTitle: 'Valoración de empresas', valText: 'Horquilla de valor por el método del múltiplo de EBITDA, deuda neta deducida.',
  disclaimer: 'Resultado orientativo. No sustituye el asesoramiento de un abogado o de un asesor fiscal.',
  faqTitle: 'Preguntas frecuentes', howTitle: 'Cómo se calcula', sources: 'Fuentes oficiales', checked: '',
  fin: {
    title: 'Calculadora de financiación para comprar una empresa',
    meta: 'Calcule el préstamo, la cuota anual y la cobertura de la deuda para comprar una empresa, con o sin pago aplazado al vendedor. Gratis e inmediato.',
    intro: 'Indique el precio, su aportación y el EBITDA de la empresa: la calculadora da el préstamo necesario, la cuota anual y el margen de seguridad.',
    price: 'Precio de compra (€)', equity: 'Aportación propia (€)', vendor: 'Pago aplazado al vendedor (€)', rate: 'Tipo de interés anual (%)', years: 'Plazo del préstamo (años)', ebitda: 'EBITDA anual de la empresa (€)',
    debt: 'Préstamo bancario', annuity: 'Cuota anual', monthly: 'Cuota mensual', interest: 'Coste total de intereses', equityShare: 'Aportación en % del precio', leverage: 'Deuda / EBITDA', coverage: 'EBITDA / cuota',
    ok: 'El EBITDA cubre la cuota con un margen cómodo.', tight: 'Margen estrecho: un mal ejercicio tensaría la tesorería.', weak: 'El EBITDA no cubre bien la cuota: hace falta más aportación, un precio menor o un plazo más largo.',
    note: 'Referencias de Seyder Deal: cómodo por encima de 1,5, estrecho entre 1,2 y 1,5, insuficiente por debajo. Cada banco aplica sus propios criterios. La devolución del pago aplazado no está incluida.',
    faq: [
      ['¿Se puede comprar una empresa sin aportación?', 'Rara vez. Los bancos piden casi siempre una aportación, que puede completarse con un pago aplazado al vendedor o con un inversor. Sin ninguna aportación, todo depende de la caja de la empresa, algo que pocos prestamistas aceptan.'],
      ['¿Qué es el pago aplazado al vendedor?', 'El vendedor acepta cobrar parte del precio más tarde, según un calendario fijado en el contrato. Reduce el préstamo bancario y muestra que confía en la continuidad del negocio.'],
      ['¿Por qué comparar la cuota con el EBITDA?', 'El EBITDA es el recurso que devuelve el préstamo. Aún hay que restar impuestos, inversiones y capital circulante, por eso una cobertura de 1 nunca basta.'],
    ],
  },
};

const it: Base = {
  lbo: { title: "Simulatore di LBO: debito, rimborso e rendimento dell'apporto", meta: "Simula un LBO a 5 anni: debito senior, dilazione del venditore, rimborso con la cassa, valore di uscita, multiplo e TIR del tuo apporto. Gratis.", intro: "Un LBO finanzia l'acquisto con debito rimborsato dalla cassa dell'azienda acquisita. Il simulatore proietta cinque anni.", price: "Prezzo di acquisto (€)", ebitda: "EBITDA attuale (€)", equity: "Apporto di capitale (€)", vendor: "Dilazione del venditore (€)", rate: "Tasso del debito senior (%)", growth: "Crescita annua dell'EBITDA (%)", capex: "Investimenti (% dell'EBITDA)", tax: "Aliquota d'imposta societaria (%)", exit: "Multiplo di EBITDA all'uscita", debt0: "Debito senior iniziale", entry: "Multiplo di ingresso", leverage: "Debito senior / EBITDA", year: "Anno", fcf: "Cassa disponibile", debtEnd: "Debito residuo", ev: "Valore d'impresa al 5° anno", exitEquity: "Valore delle tue quote al 5° anno", mom: "Multiplo dell'apporto", irr: "TIR annuo", how: "Ogni anno: EBITDA previsto meno investimenti, imposte e interessi. Tutta la cassa disponibile rimborsa il debito senior. Al quinto anno il valore d'impresa è l'EBITDA per il multiplo di uscita; si sottraggono il debito residuo e la dilazione e si aggiunge la cassa accumulata. L'imposta è calcolata senza ammortamenti: è una semplificazione. Inserisci l'aliquota applicabile nel tuo paese.", faq: [["Che cos'è un LBO?", "L'acquisto di un'azienda finanziato in gran parte con debito, assunto da una holding e rimborsato con gli utili dell'azienda acquisita."], ["Quanto debito è ragionevole?", "Dipende dalla stabilità dei risultati. Più l'EBITDA è stabile, più debito accettano le banche. Prova uno scenario senza crescita: se il debito non scende, la struttura è troppo tesa."], ["Da dove viene il rendimento di un LBO?", "Da tre fonti: il rimborso del debito, la crescita dell'EBITDA e la differenza tra multiplo di ingresso e di uscita. Un modello prudente mantiene lo stesso multiplo."]] },
  nav: 'Calcolatori',
  hubTitle: "Calcolatori gratuiti per comprare o vendere un'azienda",
  hubMeta: "Calcolatori gratuiti: valutazione d'azienda e finanziamento dell'acquisto. Risultato immediato, formula in chiaro.",
  hubIntro: 'Risultato immediato, senza registrazione. Ogni calcolatore mostra la sua formula.',
  open: 'Apri il calcolatore',
  valTitle: "Valutazione d'azienda", valText: "Forchetta di valore con il metodo del multiplo dell'EBITDA, debito netto dedotto.",
  disclaimer: 'Risultato indicativo. Non sostituisce la consulenza di un avvocato o di un commercialista.',
  faqTitle: 'Domande frequenti', howTitle: 'Come si calcola', sources: 'Fonti ufficiali', checked: '',
  fin: {
    title: "Calcolatore del finanziamento per comprare un'azienda",
    meta: "Calcola il prestito, la rata annua e la copertura del debito per comprare un'azienda, con o senza dilazione del venditore. Gratis e immediato.",
    intro: "Inserisci il prezzo, il tuo apporto e l'EBITDA dell'azienda: il calcolatore indica il prestito necessario, la rata annua e il margine di sicurezza.",
    price: 'Prezzo di acquisto (€)', equity: 'Apporto personale (€)', vendor: 'Dilazione del venditore (€)', rate: 'Tasso di interesse annuo (%)', years: 'Durata del prestito (anni)', ebitda: "EBITDA annuo dell'azienda (€)",
    debt: 'Prestito bancario', annuity: 'Rata annua', monthly: 'Rata mensile', interest: 'Costo totale degli interessi', equityShare: 'Apporto in % del prezzo', leverage: 'Debito / EBITDA', coverage: 'EBITDA / rata',
    ok: "L'EBITDA copre la rata con un margine comodo.", tight: 'Margine stretto: un esercizio debole metterebbe sotto pressione la cassa.', weak: "L'EBITDA non copre abbastanza la rata: serve più apporto, un prezzo più basso o una durata più lunga.",
    note: 'Riferimenti Seyder Deal: comodo sopra 1,5, stretto tra 1,2 e 1,5, insufficiente sotto. Ogni banca applica i propri criteri. Il rimborso della dilazione del venditore non è incluso.',
    faq: [
      ["Si può comprare un'azienda senza apporto?", "Raramente. Le banche chiedono quasi sempre un apporto, che si può integrare con una dilazione del venditore o con un investitore. Senza alcun apporto tutto dipende dalla cassa dell'azienda, cosa che pochi finanziatori accettano."],
      ['Che cos\'è la dilazione del venditore?', "Il venditore accetta di incassare parte del prezzo più tardi, secondo un piano fissato nel contratto. Riduce il prestito bancario e mostra che crede nella continuità dell'attività."],
      ["Perché confrontare la rata con l'EBITDA?", "L'EBITDA è la risorsa che rimborsa il prestito. Vanno ancora tolti imposte, investimenti e capitale circolante, quindi una copertura di 1 non basta mai."],
    ],
  },
};

export type ToolsDict = Base & Partial<Pick<typeof fr, 'fonds' | 'shares' | 'gain'>>;
const all: Record<CoreLocale, ToolsDict> = { fr, en, de, es, it };
export const t6 = (l: Locale): ToolsDict => pick(all, l, 'dict6');

export function toolText(d: ToolsDict, k: 'financing' | 'lbo' | 'fonds' | 'shares' | 'gain') {
  return k === 'financing' ? d.fin : k === 'lbo' ? d.lbo : d[k]!;
}

/** Noms courts pour le menu et les cartes. */
const TOOL_SHORT_CORE: Record<CoreLocale, Record<string, [string, string]>> = {
  fr: {
    valuation: ['Valorisation', "Combien vaut l'entreprise"], financing: ['Financement de reprise', 'Emprunt, annuité, marge de sécurité'], lbo: ['LBO', 'Dette, remboursement, TRI sur 5 ans'],
    fonds: ['Frais de cession de fonds', "Droits d'enregistrement 2026"], shares: ['Droits sur parts et actions', 'SAS 0,1 %, SARL 3 %'], gain: ['Plus-value de cession', 'Flat tax 31,4 %, abattement retraite'],
  },
  en: { valuation: ['Valuation', 'What the business is worth'], financing: ['Acquisition loan', 'Loan, repayment, safety margin'], lbo: ['LBO', 'Debt, repayment, 5-year IRR'] },
  de: { valuation: ['Unternehmenswert', 'Was das Unternehmen wert ist'], financing: ['Kauffinanzierung', 'Kredit, Rate, Sicherheitsmarge'], lbo: ['LBO', 'Kredit, Tilgung, IRR über 5 Jahre'] },
  es: { valuation: ['Valoración', 'Cuánto vale la empresa'], financing: ['Financiación de compra', 'Préstamo, cuota, margen'], lbo: ['LBO', 'Deuda, amortización, TIR a 5 años'] },
  it: { valuation: ['Valutazione', "Quanto vale l'azienda"], financing: ["Finanziamento d'acquisto", 'Prestito, rata, margine'], lbo: ['LBO', 'Debito, rimborso, TIR a 5 anni'] },
};

export const TOOL_SHORT = Object.fromEntries([...coreLocales, ...extraLocales].map((l) => [l, pick(TOOL_SHORT_CORE, l, 'toolShort')])) as Record<Locale, Record<string, [string, string]>>;
