import Link from "next/link";
import type { Guide, GuideBlock } from "@/lib/guides";

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 className="font-display mt-10 text-2xl font-semibold text-base-content md:text-3xl">
          {block.text}
        </h2>
      );
    case "p":
      return <p>{block.text}</p>;
    case "ul":
      return (
        <ul className="list-disc space-y-2 pl-6">
          {block.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="list-decimal space-y-2 pl-6">
          {block.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ol>
      );
    case "template":
      return (
        <figure className="rounded-box border border-base-300 bg-base-100 p-5">
          <figcaption className="font-semibold text-primary">
            {block.title}
          </figcaption>
          <pre className="mt-3 font-sans text-[0.95rem] leading-relaxed whitespace-pre-wrap text-base-content/85">
            {block.text}
          </pre>
        </figure>
      );
    case "tip":
      return (
        <p className="rounded-box border-l-4 border-accent bg-base-200 p-4 text-base-content/85">
          {block.text}
        </p>
      );
  }
}

/** Article de guide : contenu, puis appel à l'action et guides liés. */
export function GuideArticle({
  guide,
  related,
}: {
  guide: Guide;
  related: Guide[];
}) {
  const date = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(guide.published));
  return (
    <article className="mx-auto max-w-3xl px-5 pt-28 pb-20 md:px-8">
      <nav aria-label="Fil d'Ariane" className="text-sm text-base-content/70">
        <Link href="/" className="link-hover">
          Accueil
        </Link>{" "}
        ›{" "}
        <Link href="/guides" className="link-hover">
          Guides
        </Link>
      </nav>
      <h1 className="font-display mt-4 text-4xl leading-tight font-semibold text-primary md:text-5xl">
        {guide.title}
      </h1>
      <p className="mt-3 text-sm text-base-content/70">
        Publié le <time dateTime={guide.published}>{date}</time> · lecture{" "}
        {guide.readingMinutes} min
      </p>
      <div className="mt-8 space-y-5 text-lg leading-relaxed text-base-content/85">
        {guide.blocks.map((b, i) => (
          <Block key={i} block={b} />
        ))}
      </div>

      <aside className="mt-12 rounded-box bg-primary p-7 text-primary-content">
        <p className="font-display text-2xl font-semibold">
          Organisez votre mariage avec Madéwo
        </p>
        <p className="mt-2 opacity-90">
          Invitations sur WhatsApp, réponses en temps réel et QR code à
          l&apos;entrée. Gratuit jusqu&apos;à 20 invités.
        </p>
        <Link
          href="/evenements/nouveau"
          prefetch={false}
          className="btn btn-secondary mt-5 rounded-full"
        >
          Créer mon mariage gratuitement
        </Link>
      </aside>

      {related.length ? (
        <section aria-labelledby="guides-lies" className="mt-12">
          <h2
            id="guides-lies"
            className="font-display text-2xl font-semibold text-base-content"
          >
            À lire aussi
          </h2>
          <ul className="mt-4 grid gap-3">
            {related.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/guides/${g.slug}`}
                  className="block rounded-box border border-base-300 bg-base-100 p-4 transition-colors hover:border-secondary"
                >
                  <span className="font-semibold text-primary">{g.title}</span>
                  <span className="mt-1 block text-sm text-base-content/75">
                    {g.excerpt}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
