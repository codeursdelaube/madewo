import { MarketingShell } from "@/components/landing/MarketingShell";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <MarketingShell locale="fr">{children}</MarketingShell>;
}
