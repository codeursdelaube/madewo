/* eslint-disable @next/next/no-img-element -- SVG statique décoratif : pas besoin de l'optimiseur d'images */

type RoseStaticProps = {
  className?: string;
  /** Affiche deux feuilles sous la rose. */
  leaves?: boolean;
};

/**
 * Rose rouge décorative : un fichier SVG de 2,5 Ko mis en cache (public/roses), au lieu de
 * centaines de nœuds dans le DOM. Fichiers générés depuis rose-geometry.ts.
 */
export function RoseStatic({ className, leaves = true }: RoseStaticProps) {
  return (
    <img
      src={leaves ? "/roses/rose.svg" : "/roses/rose-sans-feuilles.svg"}
      alt=""
      aria-hidden="true"
      width={140}
      height={140}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}
