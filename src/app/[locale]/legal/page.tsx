import type { Metadata } from 'next';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';

type P = { params: Promise<{ locale: Locale }> };

// À COMPLÉTER AVANT MISE EN LIGNE : éditeur, hébergeur, contact, politique de confidentialité.
// Texte à faire valider par un juriste dans chaque langue. La page reste en noindex tant qu'elle est vide.
const PUBLISHER: Record<string, string> = {
  'Éditeur': 'SEYDER PARTNERS, SAS au capital de 20 000 €, 57 boulevard Pereire, 75017 Paris, 999 976 129 RCS Paris',
  'Directeur de la publication': 'Pierre-Marie Freulon',
  'Hébergeur': 'Hostinger International Ltd., 61 Lordou Vironos Street, 6023 Larnaca, Chypre',
  'Contact': 'contact@seyder-partners.com',
};

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  return { title: t(locale).legalTitle, alternates: alternates(locale, (l) => href(l, 'legal')), robots: { index: false, follow: true } };
}

export default async function Legal({ params }: P) {
  const { locale } = await params;
  const d = t(locale);
  return (
    <div className="wrap section narrow">
      <h1>{d.legalTitle}</h1>
      <dl className="facts">
        {Object.entries(PUBLISHER).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v || '[à compléter]'}</dd></div>
        ))}
      </dl>
    </div>
  );
}
