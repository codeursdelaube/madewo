import { FaqContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("en", "/faq");

export default function EnglishFaqPage() {
  return <FaqContent locale="en" />;
}
