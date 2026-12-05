import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { getDictionary } from "@/lib/i18n";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  const t = getDictionary();
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-content"
      >
        Aller au contenu
      </a>
      <SiteHeader t={t.nav} />
      <main id="contenu">{children}</main>
      <SiteFooter t={t.footer} />
    </>
  );
}
