import { HomeContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("en", "/");

export default function EnglishHomePage() {
  return <HomeContent locale="en" />;
}
