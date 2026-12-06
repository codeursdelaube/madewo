import { PricingContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("fr", "/tarifs");

export default function TarifsPage() {
  return <PricingContent locale="fr" />;
}
