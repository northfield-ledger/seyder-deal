'use client';

import { useEffect, useState } from 'react';

const TAG = 'GTM-WLC468GP';
const KEY = 'sd_consent';
const TEXT: Record<string, [string, string, string]> = {
  fr: ["Nous mesurons l'audience du site avec Google Analytics, uniquement si vous l'acceptez.", 'Accepter', 'Refuser'],
  en: ['We measure site traffic with Google Analytics, only if you agree.', 'Accept', 'Decline'],
  de: ['Wir messen die Reichweite der Website mit Google Analytics, nur mit Ihrer Einwilligung.', 'Akzeptieren', 'Ablehnen'],
  es: ['Medimos la audiencia del sitio con Google Analytics, solo si usted lo acepta.', 'Aceptar', 'Rechazar'],
  it: ["Misuriamo il traffico del sito con Google Analytics, solo se lo accetti.", 'Accetta', 'Rifiuta'],
};

function load() {
  const w = window as unknown as { dataLayer: unknown[]; sdGa?: boolean };
  if (w.sdGa) return;
  w.sdGa = true;
  w.dataLayer = w.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  function gtag() { w.dataLayer.push(arguments); }
  // @ts-expect-error signature variable de gtag
  gtag('js', new Date());
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${TAG}`;
  document.head.appendChild(s);
}

/** Mesure d'audience soumise au consentement : rien n'est chargé chez Google avant un clic sur « Accepter ». */
export function Consent({ locale, text }: { locale: string; text?: [string, string, string] }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (location.pathname.includes('/admin')) return;
    let v: string | null = null;
    try { v = localStorage.getItem(KEY); } catch { /* stockage indisponible */ }
    if (v === 'yes') load();
    else if (v !== 'no') setAsk(true);
  }, []);
  const answer = (yes: boolean) => {
    setAsk(false);
    try { localStorage.setItem(KEY, yes ? 'yes' : 'no'); } catch { /* idem */ }
    if (yes) load();
  };
  if (!ask) return null;
  const [msg, ok, no] = TEXT[locale] || text || TEXT.en;
  return (
    <aside className="consent" role="dialog" aria-label="Cookies">
      <p>{msg}</p>
      <div>
        <button type="button" className="btn small" onClick={() => answer(true)}>{ok}</button>
        <button type="button" className="btn small ghost" onClick={() => answer(false)}>{no}</button>
      </div>
    </aside>
  );
}
