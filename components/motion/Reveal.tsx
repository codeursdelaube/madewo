import type { ComponentPropsWithoutRef } from "react";

type RevealProps = ComponentPropsWithoutRef<"div"> & {
  /** Décalage de l'apparition, en secondes « équivalentes » (cascade). */
  delay?: number;
};

/**
 * Apparition au scroll (opacité + translation) en CSS pur : animation liée au défilement
 * (`animation-timeline: view()`, voir globals.css). Aucun JavaScript, aucune hydratation,
 * animation exécutée par le compositeur. Navigateur sans support ou « réduire les
 * animations » : le contenu s'affiche directement.
 */
export function Reveal({ delay = 0, style, children, ...rest }: RevealProps) {
  return (
    <div
      data-reveal=""
      style={{
        ...style,
        ["--reveal-stagger" as string]: Math.min(delay * 10, 4),
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
