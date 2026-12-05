"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorScreen, outlineBtn, primaryBtn } from "./ErrorScreen";

/** Erreur d'exécution dans une page : on propose de réessayer (souvent un réseau capricieux). */
export function RouteError({
  error,
  retry,
  fullScreen = true,
  home = { href: "/", label: "Retour à l'accueil" },
}: {
  error: unknown;
  retry: () => void;
  fullScreen?: boolean;
  home?: { href: string; label: string };
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <ErrorScreen
      code="Oups"
      fullScreen={fullScreen}
      title="Un petit contretemps"
      text={
        <p>
          La page n&apos;a pas pu se charger. C&apos;est souvent le réseau :
          vérifiez votre connexion puis réessayez. Si cela continue,
          écrivez-nous en indiquant la référence ci-dessous.
        </p>
      }
      actions={
        <>
          <button type="button" onClick={() => retry()} className={primaryBtn}>
            Réessayer
          </button>
          <Link href={home.href} prefetch={false} className={outlineBtn}>
            {home.label}
          </Link>
        </>
      }
      reference={digest || undefined}
    />
  );
}
