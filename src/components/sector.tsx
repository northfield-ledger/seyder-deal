/** Pictogrammes maison par secteur (tracés originaux), sur fond pastel. */
const ICONS: Record<string, string[]> = {
  retail: ['M6 8h12l-1 12H7z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  hospitality: ['M7 3v18', 'M5 3v4a2 2 0 0 0 4 0V3', 'M16 21v-9c-2-2-2-7 0-9v18'],
  crafts: ['M14 4l6 6-2 2-6-6z', 'M12 8l-8 8 4 4 8-8'],
  construction: ['M4 21V9l8-5 8 5v12', 'M9 21v-6h6v6', 'M2 21h20'],
  transport: ['M2 7h11v9H2z', 'M13 10h5l3 3v3h-8z', 'M6 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
  industry: ['M3 21V10l6 4v-4l6 4V6h6v15z', 'M7 17h2', 'M12 17h2'],
  services: ['M3 8h18v12H3z', 'M9 8V5h6v3', 'M3 13h18'],
  food: ['M4 12a8 5 0 0 1 16 0v6H4z', 'M9 9v3', 'M12 8v4', 'M15 9v3'],
  health: ['M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'],
  tech: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13 6l-2 12'],
  ecommerce: ['M3 4h3l2 11h10l2-8H7', 'M9 19m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0', 'M17 19m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
  other: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
};
const KEYS = Object.keys(ICONS);

export function SectorCover({ sector }: { sector: string }) {
  const k = ICONS[sector] ? sector : 'other';
  return (
    <div className={`cover c${KEYS.indexOf(k) % 6}`} aria-hidden>
      <svg viewBox="0 0 24 24">{ICONS[k].map((d) => <path key={d} d={d} />)}</svg>
    </div>
  );
}
