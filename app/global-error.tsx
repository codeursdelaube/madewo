"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Erreur dans le layout racine : remplace tout le document (pas de polices Google ni de
 * composants partagés ici, pour que cette page s'affiche même si tout le reste a échoué).
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <html lang="fr" data-theme="madewo">
      <body className="min-h-svh bg-base-200 text-base-content">
        <title>Un petit contretemps · Madéwo</title>
        <main className="flex min-h-svh items-center justify-center px-5 py-12">
          <div className="w-full max-w-md text-center">
            <p
              className="text-6xl text-primary"
              style={{ fontFamily: "cursive" }}
            >
              Madéwo
            </p>
            <h1 className="mt-6 text-3xl font-semibold text-primary">
              Un petit contretemps
            </h1>
            <p className="mt-4 leading-relaxed text-base-content/80">
              L&apos;application n&apos;a pas pu se charger. Vérifiez votre
              connexion puis réessayez.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => retry()}
                className="btn btn-secondary rounded-full px-7"
              >
                Réessayer
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- rechargement complet voulu */}
              <a
                href="/"
                className="btn btn-outline btn-primary rounded-full px-7"
              >
                Retour à l&apos;accueil
              </a>
            </div>
            {digest ? (
              <p className="mt-8 text-xs text-base-content/70">
                Référence : <span className="font-mono">{digest}</span>
              </p>
            ) : null}
          </div>
        </main>
      </body>
    </html>
  );
}
