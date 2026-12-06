import { en } from "./en";
import { fr, type Dictionary } from "./fr";

export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

const dictionaries: Record<Locale, Dictionary> = { fr, en };

/**
 * Dictionnaire de la langue demandée (français par défaut).
 * Vitrine : le français est à la racine (/, /tarifs, /faq), l'anglais sous /en.
 */
export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

/** Chemin de la vitrine dans une langue : localePath("en", "/tarifs") → "/en/tarifs". */
export function localePath(locale: Locale, path: string) {
  if (locale === defaultLocale) return path;
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/** Pages de la vitrine disponibles dans les deux langues. */
export const LOCALIZED_PATHS = ["/", "/tarifs", "/faq"] as const;

export type { Dictionary };
