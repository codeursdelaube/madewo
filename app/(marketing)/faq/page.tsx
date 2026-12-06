import { FaqContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("fr", "/faq");

export default function FaqPage() {
  return <FaqContent locale="fr" />;
}
