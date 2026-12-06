import { PricingContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("en", "/tarifs");

export default function EnglishPricingPage() {
  return <PricingContent locale="en" />;
}
