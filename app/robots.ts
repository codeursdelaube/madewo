import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

/** Seule la vitrine est indexée : espace organisateur, invitations et API sont privés. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/i/",
          "/e/",
          "/evenements",
          "/tableau-de-bord",
          "/scanner",
          "/connexion",
          "/auth/",
          "/paiement-simule",
          "/hors-ligne",
        ],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
