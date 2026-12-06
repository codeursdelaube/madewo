/** Balise JSON-LD (données structurées pour les moteurs de recherche). */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // « < » échappé : le contenu ne peut pas fermer la balise script.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\u003c"),
      }}
    />
  );
}
