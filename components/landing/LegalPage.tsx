/** Mise en page commune des pages légales. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 pt-28 pb-20 md:px-8">
      <h1 className="font-display text-4xl font-semibold text-primary md:text-5xl">
        {title}
      </h1>
      <p className="mt-2 text-sm text-base-content/70">
        Dernière mise à jour : {updated}
      </p>
      <div role="note" className="alert alert-warning mt-6 text-sm">
        Document provisoire, à faire relire par un juriste avant la mise en
        ligne.
      </div>
      <div className="mt-8 space-y-6 leading-relaxed text-base-content/85 [&_h2]:font-display [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-base-content [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </article>
  );
}
