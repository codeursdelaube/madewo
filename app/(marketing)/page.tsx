import { Hero } from "@/components/landing/Hero";
import {
  CardSection,
  DayJSection,
  Faq,
  Features,
  FinalCta,
  HowItWorks,
  MeaningSection,
  Pricing,
} from "@/components/landing/Sections";
import { getDictionary } from "@/lib/i18n";

/**
 * Landing page — sections dans l'ordre du cahier des charges.
 * Pas de section témoignages tant qu'il n'y a pas de vrais retours clients.
 */
export default function HomePage() {
  const t = getDictionary();
  return (
    <>
      <Hero t={t.hero} />
      <MeaningSection t={t.meaning} />
      <CardSection t={t.card} />
      <HowItWorks t={t.how} />
      <DayJSection t={t.dayJ} />
      <Features t={t.features} />
      <Pricing t={t.pricing} />
      <Faq t={t.faq} limit={4} />
      <FinalCta t={t.finalCta} />
    </>
  );
}
