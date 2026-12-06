import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideArticle } from "@/components/landing/GuideArticle";
import { JsonLd } from "@/components/seo/JsonLd";
import { GUIDES, getGuide } from "@/lib/guides";
import { OG_IMAGE, siteUrl } from "@/lib/seo";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  const url = `/guides/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "Madéwo",
      locale: "fr_FR",
      url,
      title: guide.title,
      description: guide.description,
      publishedTime: guide.published,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.description,
      images: [OG_IMAGE.url],
    },
  };
}

export default async function GuidePage({
  params,
}: PageProps<"/guides/[slug]">) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const url = `${siteUrl()}/guides/${guide.slug}`;
  const related = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              headline: guide.title,
              description: guide.description,
              datePublished: guide.published,
              dateModified: guide.published,
              inLanguage: "fr",
              mainEntityOfPage: url,
              image: `${siteUrl()}${OG_IMAGE.url}`,
              author: { "@type": "Organization", name: "Madéwo" },
              publisher: { "@id": `${siteUrl()}/#organisation` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Accueil",
                  item: `${siteUrl()}/`,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Guides",
                  item: `${siteUrl()}/guides`,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: guide.title,
                  item: url,
                },
              ],
            },
          ],
        }}
      />
      <GuideArticle guide={guide} related={related} />
    </>
  );
}
