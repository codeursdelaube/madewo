"use client";

import { LazyMotion, MotionConfig } from "motion/react";

// Les fonctionnalités d'animation (domAnimation) sont chargées de façon asynchrone :
// elles ne pèsent pas sur le premier affichage. Les composants `m.*` s'affichent
// immédiatement et s'animent dès que le module est arrivé.
const loadFeatures = () =>
  import("./motion-features").then((mod) => mod.default);

/**
 * LazyMotion : `strict` interdit `motion.*` (utiliser `m.*`) pour garder un bundle léger.
 * reducedMotion="user" : coupe les animations de transformation si l'utilisateur a
 * activé « réduire les animations ».
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
