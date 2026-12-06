import { HomeContent, marketingMetadata } from "@/components/landing/pages";

export const metadata = marketingMetadata("fr", "/");

/** Landing (français). Pas de section témoignages tant qu'il n'y a pas de vrais retours clients. */
export default function HomePage() {
  return <HomeContent locale="fr" />;
}
