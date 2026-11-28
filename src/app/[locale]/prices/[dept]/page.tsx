import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { alternates, formatEur, href, Locale } from '@/lib/i18n';
import { t3 } from '@/lib/dict3';
import { bodaccDept, deptFromSlug, deptSlug } from '@/lib/bodacc';
import { Breadcrumbs } from '@/components/ui';
import { SalesTable, SectorTable, SourceNote } from '@/components/prices';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale; dept: string }> };

/** Seuil d'indexation : pas de page pauvre dans l'index. */
const MIN_SALES = 10;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, dept } = await params;
  const v = await bodaccDept(deptFromSlug(dept));
  if (!v) return { robots: { index: false, follow: true } };
  const d = t3(locale);
  const name = `${v.name || v.code} (${v.code})`;
  // Les libellés d'activité sont en français : seule la version française est indexée.
  const indexable = locale === 'fr' && v.priced >= MIN_SALES;
  return {
    title: d.deptTitle(name),
    description: d.deptDescription(name, v.priced),
    alternates: indexable ? { canonical: alternates(locale, (l) => href(l, 'prices', deptSlug(v.code, v.name))).canonical } : undefined,
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function DeptPrices({ params }: P) {
  const { locale, dept } = await params;
  const v = await bodaccDept(deptFromSlug(dept));
  if (!v) notFound();
  const d = t3(locale);
  const name = `${v.name || v.code} (${v.code})`;
  return (
    <div className="wrap section">
      <Breadcrumbs items={[{ name: 'Seyder Deal', path: href(locale) }, { name: d.nav, path: href(locale, 'prices') }, { name }]} />
      <h1>{d.deptTitle(name)}</h1>
      <p className="lead">{d.deptIntro(name, v.priced, formatEur(v.median == null ? null : Math.round(v.median), locale) || '')}</p>
      <h2>{d.bySector}</h2>
      <SectorTable rows={v.sectors} locale={locale} />
      <p className="muted small">{d.rangeNote}</p>
      <p><Link className="btn" href={href(locale, 'valuation')}>{d.cta}</Link></p>
      <h2>{d.recent}</h2>
      <SalesTable rows={v.recent} locale={locale} />
      <p><Link href={href(locale, 'prices')}>{d.all}</Link></p>
      <SourceNote locale={locale} />
    </div>
  );
}
