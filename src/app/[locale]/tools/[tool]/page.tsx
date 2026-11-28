import type { Metadata } from 'next';
import { AlertBox } from '@/components/alert-box';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { abs, alternates, href, Locale, locales } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { t6, toolText } from '@/lib/dict6';
import { TOOL_KEYS, TOOL_SLUGS, toolFromSlug } from '@/lib/tools';
import { Breadcrumbs, JsonLd } from '@/components/ui';
import { FinancingCalc, FondsCalc, GainCalc, LboCalc, SharesCalc } from '@/components/tools-client';

type P = { params: Promise<{ locale: Locale; tool: string }> };

export function generateStaticParams() {
  return locales.flatMap((locale) => TOOL_KEYS.filter((k) => TOOL_SLUGS[k][locale]).map((k) => ({ locale, tool: TOOL_SLUGS[k][locale]! })));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, tool } = await params;
  const key = toolFromSlug(locale, tool);
  if (!key) return {};
  const d = t6(locale);
  const x = toolText(d, key);
  return {
    title: x.title,
    description: x.meta,
    alternates: alternates(locale, (l) => (TOOL_SLUGS[key][l] ? href(l, 'tools', TOOL_SLUGS[key][l]) : null)),
  };
}

export default async function ToolPage({ params }: P) {
  const { locale, tool } = await params;
  const key = toolFromSlug(locale, tool);
  if (!key) notFound();
  const d = t6(locale);
  const x = toolText(d, key);
  const labels = Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
  const how = 'how' in x ? x.how : null;
  const src = 'src' in x ? x.src : null;
  const url = abs(href(locale, 'tools', tool));
  return (
    <div className="wrap section narrow">
      <Breadcrumbs items={[{ name: t(locale).home, path: href(locale) }, { name: d.nav, path: href(locale, 'tools') }, { name: x.title }]} />
      <h1>{x.title}</h1>
      <p className="lead">{x.intro}</p>
      {key === 'financing' && <FinancingCalc l={labels} locale={locale} />}
      {key === 'lbo' && <LboCalc l={labels} locale={locale} />}
      {key === 'fonds' && <FondsCalc l={labels} />}
      {key === 'shares' && <SharesCalc l={labels} />}
      {key === 'gain' && <GainCalc l={labels} />}
      <p className="small muted">{d.disclaimer}</p>
      <div className="prose">
        {how && (<><h2>{d.howTitle}</h2><p>{how}</p></>)}
        <h2>{d.faqTitle}</h2>
        {x.faq.map(([q, a]) => (<div key={q}><h3>{q}</h3><p>{a}</p></div>))}
        {src && (
          <>
            <h2>{d.sources}</h2>
            <ul>{src.map(([name, u]) => <li key={u}><a href={u} rel="noopener nofollow" target="_blank">{name}</a></li>)}</ul>
            <p className="small muted">{d.checked}</p>
          </>
        )}
      </div>
      <AlertBox locale={locale} />
      <p className="cta-row">
        <Link className="btn" href={href(locale, 'valuation')}>{d.valTitle}</Link>
        <Link className="link-strong" href={href(locale, 'tools')}>{d.nav} →</Link>
      </p>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'WebApplication', name: x.title, description: x.meta, url,
        applicationCategory: 'FinanceApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, inLanguage: locale,
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: x.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      }} />
    </div>
  );
}
