import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { alternates, href, Locale } from '@/lib/i18n';
import { t5 } from '@/lib/dict5';
import { deptFromSlug, deptSlug, procDept } from '@/lib/bodacc';
import { Breadcrumbs } from '@/components/ui';
import { ProcTable } from '@/components/proc';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ locale: Locale; dept: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, dept } = await params;
  const v = await procDept(deptFromSlug(dept));
  if (!v) return { robots: { index: false, follow: true } };
  const d = t5(locale);
  const name = `${v.name || v.code} (${v.code})`;
  const indexable = v.rows.length >= 10;
  return {
    title: d.deptTitle(name),
    description: d.deptDescription(name, v.rows.length),
    alternates: indexable ? alternates(locale, (l) => href(l, 'distressed', deptSlug(v.code, v.name))) : undefined,
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function DeptDistressed({ params }: P) {
  const { locale, dept } = await params;
  const v = await procDept(deptFromSlug(dept));
  if (!v) notFound();
  const d = t5(locale);
  const name = `${v.name || v.code} (${v.code})`;
  return (
    <div className="wrap section">
      <Breadcrumbs items={[{ name: 'Seyder Deal', path: href(locale) }, { name: d.nav, path: href(locale, 'distressed') }, { name }]} />
      <h1>{d.deptTitle(name)}</h1>
      <p className="lead">{d.intro}</p>
      <p className="muted small">{d.warn}</p>
      <ProcTable rows={v.rows} locale={locale} />
      <p><Link href={href(locale, 'distressed')}>{d.all}</Link></p>
      <p className="muted small">{d.source}</p>
    </div>
  );
}
