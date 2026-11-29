import type { Metadata } from 'next';
import { abs, href, Locale } from '@/lib/i18n';
import { OfferBuilder } from '@/components/offer-builder';

type P = { params: Promise<{ locale: Locale }> };

const TITLE = 'Offre de reprise : modèle complet pour le tribunal (plan de cession)';
const DESC = 'Préparez gratuitement votre offre de reprise d’une entreprise en redressement ou liquidation judiciaire : les 9 mentions obligatoires de l’article L. 642-2, la liste des pièces et un document prêt à imprimer.';

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  // Outil de droit français : une seule version indexée, en français.
  return { title: TITLE, description: DESC, alternates: { canonical: abs(href('fr', 'offer')) }, robots: locale === 'fr' ? undefined : { index: false, follow: true } };
}

export default async function Offer({ params }: P) {
  const { locale } = await params;
  return (
    <div className="wrap section narrow">
      <div className="noprint">
        <h1>Préparer une offre de reprise</h1>
        <p className="lead">Pour reprendre une entreprise en redressement ou en liquidation judiciaire, l’offre doit être écrite et contenir neuf indications fixées par l’article L. 642-2 du code de commerce. Ce formulaire les reprend une à une et produit un dossier prêt à imprimer.</p>
        {locale !== 'fr' && <p className="muted">This tool follows French insolvency law and is available in French only.</p>}
        <p className="small muted">Rubriques reprises de l’article L. 642-2, II du code de commerce (texte consulté le 29/11/2026). Ce document est une aide à la rédaction, pas un conseil juridique : faites relire votre offre par un avocat avant de la déposer. Une offre déposée ne peut plus être retirée.</p>
      </div>
      <OfferBuilder />
    </div>
  );
}
