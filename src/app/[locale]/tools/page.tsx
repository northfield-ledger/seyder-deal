import type { Metadata } from 'next';
import { AlertBox } from '@/components/alert-box';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t6 } from '@/lib/dict6';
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
  const cards = [
    { title: d.valTitle, text: d.valText, url: href(locale, 'valuation') },
    ...toolsFor(locale).map((k) => {
      const x = k === 'financing' ? d.fin : d[k]!;
      return { title: x.title, text: x.meta, url: href(locale, 'tools', TOOL_SLUGS[k][locale]) };
    }),
  ];
  return (
    <div className="wrap section narrow">
      <h1>{d.hubTitle}</h1>
      <p className="lead">{d.hubIntro}</p>
      {cards.map((c) => (
        <article key={c.url} className="post-item">
          <h2><Link href={c.url}>{c.title}</Link></h2>
          <p>{c.text}</p>
          <Link href={c.url}>{d.open} →</Link>
        </article>
      ))}
      <AlertBox locale={locale} />
      <p className="small muted">{d.disclaimer}</p>
    </div>
  );
}
