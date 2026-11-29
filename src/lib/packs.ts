import type { CoreLocale, ExtraLocale, Locale } from './i18n';
import type { Dict } from './dict';
import type { D2 } from './dict2';
import type { D3 } from './dict3';
import type { D4 } from './dict4';
import type { D5 } from './dict5';
import type { ToolsDict } from './dict6';
import type { Home } from './dict7';
import type { D8 } from './dict8';
import type { DFav } from './dict-fav';
import type { Doc } from './privacy';
import nl from './locales/nl';
import pt from './locales/pt';
import pl from './locales/pl';
import sv from './locales/sv';
import da from './locales/da';
import fi from './locales/fi';
import cs from './locales/cs';
import sk from './locales/sk';
import hu from './locales/hu';
import ro from './locales/ro';
import bg from './locales/bg';
import el from './locales/el';
import hr from './locales/hr';
import sl from './locales/sl';
import et from './locales/et';
import lv from './locales/lv';
import lt from './locales/lt';

/**
 * Pack d'une langue supplémentaire : mêmes formes que les objets `en` des dictionnaires.
 * Toute clé absente retombe sur l'anglais (à éviter : le pack doit être complet avant "ready": true).
 */
export type Pack = Partial<{
  dict: Dict; dict2: D2; dict3: D3; dict4: D4; dict5: D5; dict6: ToolsDict;
  toolShort: Record<string, [string, string]>;
  home: Home; dict8: D8; fav: DFav; privacy: Doc;
  kinds: { sale: string; investors: string; partnership: string }; kindLabel: string;
  sectors: Record<string, string>;
  misc: Record<string, unknown>;
}>;

const PACKS: Record<ExtraLocale, Pack> = { nl, pt, pl, sv, da, fi, cs, sk, hu, ro, bg, el, hr, sl, et, lv, lt };

/** Valeur pour la langue demandée : dictionnaire d'origine, sinon pack, sinon anglais. */
export function pick<T>(rec: Record<CoreLocale, T>, locale: Locale, key: keyof Pack): T {
  if (locale in rec) return rec[locale as CoreLocale];
  return ((PACKS[locale as ExtraLocale] || {})[key] as T | undefined) ?? rec.en;
}
export function packOf(locale: Locale): Pack {
  return PACKS[locale as ExtraLocale] || {};
}
export type FullPack = Required<Pack>;
