import type { Metadata } from 'next';
import { alternates, href, Locale } from '@/lib/i18n';
import { t2 } from '@/lib/dict2';
import { submitConfidential } from '@/lib/actions';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ sent?: string; error?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const c = t2(locale).c;
  return { title: c.title, description: c.meta, alternates: alternates(locale, (l) => href(l, 'confidential')) };
}

export default async function Confidential({ params, searchParams }: P) {
  const { locale } = await params;
  const sp = await searchParams;
  const c = t2(locale).c;
  const Form = ({ side }: { side: 'seller' | 'buyer' }) => (
    <form id={side} className="form" action={submitConfidential}>
      <h2>{side === 'seller' ? c.seller : c.buyer}</h2>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="side" value={side} />
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
      <label>{c.name}<input name="name" required maxLength={120} autoComplete="name" /></label>
      <label>{c.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
      <label>{c.phone}<input name="phone" maxLength={40} autoComplete="tel" /></label>
      <label>{c.company}<input name="company" maxLength={160} autoComplete="organization" /></label>
      <label>{c.size}<input name="size" maxLength={40} /></label>
      <label>{side === 'seller' ? c.messageSeller : c.messageBuyer}<textarea name="message" required minLength={10} maxLength={4000} rows={5} /></label>
      <label className="check"><input type="checkbox" name="consent" required /> {c.consent}</label>
      <button className="btn" type="submit">{c.submit}</button>
      <p className="small muted">{c.note}</p>
    </form>
  );
  return (
    <div className="wrap section">
      <h1>{c.title}</h1>
      <p className="lead">{c.intro}</p>
      {sp.sent && <p className="ok" role="status">{c.sent}</p>}
      {sp.error && <p className="err" role="alert">{c.error}</p>}
      {!sp.sent && (
        <div className="two">
          <Form side="seller" />
          <Form side="buyer" />
        </div>
      )}
    </div>
  );
}
