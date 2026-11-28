import type { Metadata } from 'next';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';

type P = { params: Promise<{ locale: Locale }> };

// À COMPLÉTER AVANT MISE EN LIGNE : éditeur, hébergeur, contact, politique de confidentialité.
// Texte à faire valider par un juriste dans chaque langue. La page reste en noindex tant qu'elle est vide.
const PUBLISHER = {
  company: '', // ex. raison sociale, forme, capital, siège, numéro d'immatriculation
  director: '',
  host: '',
  contact: '',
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
