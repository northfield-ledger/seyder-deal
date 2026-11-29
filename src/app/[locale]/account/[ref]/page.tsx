import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { href, Locale } from '@/lib/i18n';
import { currentUser } from '@/lib/auth';
import { getWorkspace } from '@/lib/favs';
import { saveWorkspace } from '@/lib/actions';
import { Workspace } from '@/components/workspace';
import { t5 } from '@/lib/dict5';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dossier de reprise', robots: { index: false, follow: false } };

type P = { params: Promise<{ locale: Locale; ref: string }> };

export default async function Dossier({ params }: P) {
  const { locale, ref } = await params;
  const user = await currentUser();
  if (!user) redirect(href(locale, 'account'));
  const siren = decodeURIComponent(ref);
  if (!/^[A-Za-z0-9:._-]{1,40}$/.test(siren)) notFound();
  const w = await getWorkspace(user.id, siren);
  if (!w) notFound();
  const lastCa = (w.fin || []).filter((x) => x.ca).sort((a, b) => b.y - a.y)[0]?.ca ?? null;
  return (
    <div className="wrap section">
      <p className="noprint"><Link href={`${href(locale, 'account')}#dossiers`}>← Mes dossiers</Link></p>
      <h1 lang="fr">{w.name}</h1>
      <p className="muted">{t5('fr').kinds[w.kind]}{w.tribunal ? ` · ${w.tribunal}` : ''}{w.city ? ` · ${w.city}` : ''}{w.url ? <> · <a href={w.url} rel="noopener nofollow" target="_blank">avis officiel ↗</a></> : null}</p>
      {locale !== 'fr' && <p className="muted small noprint">This workspace follows French insolvency practice and is available in French only.</p>}
      <Workspace company={{ siren: w.siren, name: w.name, tribunal: w.tribunal, kind: w.kind, ca: lastCa, isFr: w.country === 'FR' }} initial={w.data || {}} save={saveWorkspace} />
    </div>
  );
}
