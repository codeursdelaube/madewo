"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALIZED_PATHS, localePath, type Locale } from "@/lib/i18n";

/** Lien vers la même page dans l'autre langue (accueil, tarifs, FAQ ; sinon l'accueil). */
export function LanguageSwitch({
  locale,
  label,
  aria,
  className,
}: {
  locale: Locale;
  label: string;
  aria: string;
  className?: string;
}) {
  const pathname = usePathname() ?? "/";
  const base =
    locale === "en" ? pathname.replace(/^\/en(?=\/|$)/, "") || "/" : pathname;
  const page = (LOCALIZED_PATHS as readonly string[]).includes(base)
    ? base
    : "/";
  const target: Locale = locale === "en" ? "fr" : "en";
  return (
    <Link
      href={localePath(target, page)}
      hrefLang={target}
      lang={target}
      aria-label={aria}
      className={className}
    >
      {label}
    </Link>
  );
}
