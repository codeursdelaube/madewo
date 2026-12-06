import type { ReactNode } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** En-tête, contenu et pied de page de la vitrine, dans une langue. */
export function MarketingShell({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const t = getDictionary(locale);
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-content"
      >
        {t.nav.skip}
      </a>
      <SiteHeader t={t.nav} locale={locale} />
      <main id="contenu">{children}</main>
      <SiteFooter t={t.footer} locale={locale} />
    </>
  );
}
