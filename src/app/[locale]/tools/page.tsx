import type { Metadata } from 'next';
import { AlertBox } from '@/components/alert-box';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t6, TOOL_SHORT } from '@/lib/dict6';
import { TOOL_SLUGS, toolsFor } from '@/lib/tools';

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t6(locale);
  return { title: d.hubTitle, description: d.hubMeta, alternates: alternates(locale, (l) => href(l, 'tools')) };
}

export default async function Tools({ params }: P) {
  const { locale } = await params;
  const d = t6(locale);
  const sh = TOOL_SHORT[locale];
  const cards = [
    { key: 'valuation', url: href(locale, 'valuation') },
    ...toolsFor(locale).map((k) => ({ key: k as string, url: href(locale, 'tools', TOOL_SLUGS[k][locale]) })),
  ];
  return (
    <div className="wrap section">
      <h1>{d.hubTitle}</h1>
      <p className="lead">{d.hubIntro}</p>
      <div className="tool-grid">
        {cards.map((c) => (
          <Link key={c.url} className="tool-card" href={c.url}>
            <strong>{sh[c.key][0]}</strong>
            <span>{sh[c.key][1]}</span>
            <em>{d.open} →</em>
          </Link>
        ))}
      </div>
      <AlertBox locale={locale} />
      <p className="small muted">{d.disclaimer}</p>
    </div>
  );
}
