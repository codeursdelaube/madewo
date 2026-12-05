"use client";

import { RouteError } from "@/components/errors/RouteError";

/** Dans l'espace organisateur : l'en-tête et le menu restent affichés. */
export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      fullScreen={false}
      home={{ href: "/tableau-de-bord", label: "Mes événements" }}
    />
  );
}
