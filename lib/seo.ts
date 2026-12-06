import { PLANS } from "@/config/plans";
import type { Dictionary, Locale } from "@/lib/i18n";
import { localePath } from "@/lib/i18n";

/** URL publique du site (sans barre finale). */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

/** Image d'aperçu par défaut (réseaux sociaux, WhatsApp). */
export const OG_IMAGE = {
  url: "/hero/hero-kente.jpg",
  width: 1536,
  height: 1024,
  alt: "Madéwo : mariage traditionnel, échange des alliances en kente blanc et or",
};

/** Données structurées de la page d'accueil : organisation, site et application. */
export function homeJsonLd(locale: Locale, t: Dictionary) {
  const url = `${siteUrl()}${localePath(locale, "/")}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl()}/#organisation`,
        name: "Madéwo",
        url: siteUrl(),
        logo: `${siteUrl()}/icons/icon-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl()}/#site`,
        name: "Madéwo",
        url: siteUrl(),
        inLanguage: ["fr", "en"],
        publisher: { "@id": `${siteUrl()}/#organisation` },
      },
      {
        "@type": "SoftwareApplication",
        name: "Madéwo",
        url,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Android, iOS, Web",
        inLanguage: locale,
        description: t.meta.homeDescription,
        image: `${siteUrl()}${OG_IMAGE.url}`,
        publisher: { "@id": `${siteUrl()}/#organisation` },
        offers: PLANS.map((p) => ({
          "@type": "Offer",
          name: p.name,
          price: p.price,
          priceCurrency: "XOF",
          url: `${siteUrl()}${localePath(locale, "/tarifs")}`,
        })),
      },
    ],
  };
}

/** Données structurées d'une FAQ (questions et réponses réellement affichées sur la page). */
export function faqJsonLd(faq: Dictionary["faq"]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
