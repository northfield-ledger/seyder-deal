import { Locale } from '@/lib/i18n';
import { t5 } from '@/lib/dict5';
import { subscribeAlert } from '@/lib/actions';

/** Inscription à l'alerte gratuite (double consentement explicite), réutilisable sur toutes les pages. */
export function AlertBox({ locale }: { locale: Locale }) {
  const d = t5(locale);
  return (
    <section className="alert-band">
      <h2>{d.alert.title}</h2>
      <form className="band-form" action={subscribeAlert}>
        <p className="muted small">{d.alert.intro}</p>
        <input type="hidden" name="locale" value={locale} />
        <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden />
        <label>{d.alert.email}<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <button className="btn" type="submit">{d.alert.submit}</button>
        <label className="check"><input type="checkbox" name="consent" required /> {d.alert.consent}</label>
      </form>
    </section>
  );
}
