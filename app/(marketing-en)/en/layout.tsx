import { HtmlLang } from "@/components/landing/HtmlLang";
import { MarketingShell } from "@/components/landing/MarketingShell";

/** Vitrine en anglais (/en, /en/tarifs, /en/faq). L'espace organisateur reste en français. */
export default function EnglishMarketingLayout({
  children,
}: LayoutProps<"/en">) {
  return (
    <>
      <HtmlLang lang="en" />
      <MarketingShell locale="en">{children}</MarketingShell>
    </>
  );
}
