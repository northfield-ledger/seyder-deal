import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { PRIVACY } from '@/lib/privacy';

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = PRIVACY[locale];
  return { title: d.title, description: d.meta, alternates: alternates(locale, (l) => href(l, 'privacy')) };
}

export default async function Privacy({ params }: P) {
  const { locale } = await params;
  const d = PRIVACY[locale];
  return (
    <div className="wrap section narrow prose">
      <h1>{d.title}</h1>
      <p className="muted small">{d.updated}</p>
      {d.sections.map(([h, ps]) => (
        <section key={h}>
          <h2>{h}</h2>
          {ps.length > 1 ? <ul>{ps.map((p) => <li key={p}>{p}</li>)}</ul> : <p>{ps[0]}</p>}
        </section>
      ))}
      <p><Link href={href(locale, 'legal')}>{t(locale).legalTitle}</Link></p>
    </div>
  );
}
