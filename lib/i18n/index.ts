import { en } from "./en";
import { fr, type Dictionary } from "./fr";

export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

const dictionaries: Record<Locale, Dictionary> = { fr, en };

/**
 * Dictionnaire de la langue demandée (français par défaut).
 * L'anglais est prêt côté textes ; le choix de langue dans l'interface arrive en phase 3.
 */
export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

export type { Dictionary };
