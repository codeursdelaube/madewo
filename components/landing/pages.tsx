import type { Metadata } from "next";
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
import { FEATURES } from "@/config/features";
import { ADDONS, POT_COMMISSION_RATE, formatXof } from "@/config/plans";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

/** Métadonnées d'une page de la vitrine, avec ses équivalents dans l'autre langue. */
export function marketingMetadata(
  locale: Locale,
  path: "/" | "/tarifs" | "/faq",
): Metadata {
  const m = getDictionary(locale).meta;
  const [title, description] =
    path === "/"
      ? [m.homeTitle, m.homeDescription]
      : path === "/tarifs"
        ? [m.pricingTitle, m.pricingDescription]
        : [m.faqTitle, m.faqDescription];
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: {
      canonical: localePath(locale, path),
      languages: { fr: localePath("fr", path), en: localePath("en", path) },
    },
    openGraph: {
      locale: locale === "en" ? "en_US" : "fr_FR",
      title,
      description,
    },
  };
}

/** Landing — sections dans l'ordre du cahier des charges. */
export function HomeContent({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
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

export function PricingContent({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <div className="pt-16">
      <Pricing t={t.pricing} headingLevel={1} />
      <section className="bg-base-100 py-16" aria-labelledby="addons-title">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <h2
            id="addons-title"
            className="font-display text-3xl font-semibold text-primary"
          >
            {t.addons.title}
          </h2>
          <ul className="mt-6 divide-y divide-base-300 rounded-box border border-base-300">
            {ADDONS.map((a) => (
              <li
                key={a.key}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <span>
                  {t.addons.labels[a.key]}
                  {a.key === "POT_ESSENTIEL" && !FEATURES.pot
                    ? ` (${t.addons.soon})`
                    : ""}
                </span>
                <span className="font-semibold whitespace-nowrap">
                  {formatXof(a.price)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-base-content/75">
            {t.addons.note(Math.round(POT_COMMISSION_RATE * 100), FEATURES.pot)}
          </p>
        </div>
      </section>
      <Faq t={t.faq} />
    </div>
  );
}

export function FaqContent({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <div className="pt-16">
      <Faq t={t.faq} headingLevel={1} />
      <FinalCta t={t.finalCta} />
    </div>
  );
}
