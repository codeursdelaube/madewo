import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { localePath } from "@/lib/i18n";
import { siteUrl } from "@/lib/seo";

/** Plan du site : pages publiques, avec leurs équivalents français / anglais. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const bilingual = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/tarifs", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/faq", priority: 0.7, changeFrequency: "monthly" as const },
  ];
  const entries: MetadataRoute.Sitemap = [];
  for (const page of bilingual) {
    const languages = {
      fr: `${base}${localePath("fr", page.path)}`,
      en: `${base}${localePath("en", page.path)}`,
    };
    for (const locale of ["fr", "en"] as const) {
      entries.push({
        url: languages[locale],
        changeFrequency: page.changeFrequency,
        priority: locale === "fr" ? page.priority : page.priority - 0.1,
        alternates: { languages },
      });
    }
  }
  entries.push({
    url: `${base}/guides`,
    changeFrequency: "weekly",
    priority: 0.8,
  });
  for (const g of GUIDES) {
    entries.push({
      url: `${base}/guides/${g.slug}`,
      lastModified: g.published,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  for (const path of ["/cgu", "/confidentialite"]) {
    entries.push({
      url: `${base}${path}`,
      changeFrequency: "yearly",
      priority: 0.3,
    });
  }
  return entries;
}
