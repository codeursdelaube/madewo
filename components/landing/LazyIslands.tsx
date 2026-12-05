"use client";

import { Suspense, lazy } from "react";
import { WhenVisible } from "@/components/motion/WhenVisible";
import type { Dictionary } from "@/lib/i18n";

/*
 * Îlots interactifs de la landing, chargés à la demande : leur code (et Motion) n'est
 * téléchargé et exécuté qu'à l'approche de l'écran. En attendant, un aperçu statique de
 * même taille, rendu côté serveur, occupe la place (aucun décalage de mise en page).
 */

const CardShowcase = lazy(() =>
  import("./CardShowcase").then((m) => ({ default: m.CardShowcase })),
);
const ScanDemo = lazy(() =>
  import("./ScanDemo").then((m) => ({ default: m.ScanDemo })),
);
const RoseBloom = lazy(() =>
  import("./RoseBloom").then((m) => ({ default: m.RoseBloom })),
);

export function LazyCardShowcase({
  t,
  fallback,
}: {
  t: Dictionary["card"];
  fallback: React.ReactNode;
}) {
  return (
    <WhenVisible fallback={fallback}>
      <Suspense fallback={fallback}>
        <CardShowcase t={t} />
      </Suspense>
    </WhenVisible>
  );
}

export function LazyScanDemo({
  t,
  qrSvg,
  fallback,
}: {
  t: Dictionary["dayJ"];
  qrSvg: string;
  fallback: React.ReactNode;
}) {
  return (
    <WhenVisible fallback={fallback}>
      <Suspense fallback={fallback}>
        <ScanDemo t={t} qrSvg={qrSvg} />
      </Suspense>
    </WhenVisible>
  );
}

export function LazyRoseBloom({
  className,
  fallback,
}: {
  className?: string;
  fallback: React.ReactNode;
}) {
  return (
    <WhenVisible
      fallback={fallback}
      rootMargin="150px 0px"
      className={className}
    >
      <Suspense fallback={fallback}>
        <RoseBloom className="size-full" />
      </Suspense>
    </WhenVisible>
  );
}
