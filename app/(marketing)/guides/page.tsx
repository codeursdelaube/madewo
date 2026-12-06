import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { GUIDES } from "@/lib/guides";
import { OG_IMAGE, siteUrl } from "@/lib/seo";

const title = "Guides pour organiser votre mariage";
const description =
  "Dot, invitations WhatsApp, liste d'invités, contrôle d'entrée, plusieurs cérémonies : nos guides pratiques pour organiser votre mariage en Afrique de l'Ouest.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guides" },
  openGraph: {
    type: "website",
    siteName: "Madéwo",
    locale: "fr_FR",
    url: "/guides",
    title,
    description,
    images: [OG_IMAGE],
  },
};

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-28 pb-20 md:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: title,
          description,
          url: `${siteUrl()}/guides`,
          hasPart: GUIDES.map((g) => ({
            "@type": "Article",
            headline: g.title,
            url: `${siteUrl()}/guides/${g.slug}`,
          })),
        }}
      />
      <p className="eyebrow">Guides</p>
      <h1 className="font-display mt-3 text-4xl leading-tight font-semibold text-primary md:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-base-content/80">
        Des conseils concrets, de la dot à la réception, pour préparer chaque
        étape sereinement.
      </p>
      <ul className="mt-10 grid gap-5 md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/guides/${g.slug}`}
              className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-6 transition-colors hover:border-secondary"
            >
              <span className="font-display text-2xl leading-snug font-semibold text-primary">
                {g.title}
              </span>
              <span className="mt-3 text-base-content/80">{g.excerpt}</span>
              <span className="mt-4 text-sm text-base-content/60">
                Lecture {g.readingMinutes} min
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
