'use client';

import { useEffect, useState } from 'react';

/** Rappel discret de l'alerte gratuite : apparaît après lecture, se ferme une fois pour toutes, ne masque rien. */
export function Nudge({ title, cta, url }: { title: string; cta: string; url: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem('sd_nudge')) return; } catch { /* stockage indisponible */ }
    if (location.pathname === url || location.search.includes('alert=')) return;
    const show = () => setOpen(true);
    const timer = setTimeout(show, 40000);
    const onScroll = () => { if (window.scrollY > document.body.scrollHeight * 0.5) show(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
  }, [url]);
  const close = () => { setOpen(false); try { localStorage.setItem('sd_nudge', '1'); } catch { /* idem */ } };
  if (!open) return null;
  return (
    <aside className="nudge" role="complementary">
      <button type="button" aria-label="×" onClick={close}>×</button>
      <p>{title}</p>
      <a className="btn small" href={`${url}#alert`} onClick={close}>{cta}</a>
    </aside>
  );
}
