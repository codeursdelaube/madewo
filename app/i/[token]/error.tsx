"use client";

import { useEffect } from "react";
import { ErrorScreen, primaryBtn } from "@/components/errors/ErrorScreen";

/** Page invité : pas de lien vers l'espace organisateur, juste « réessayer ». */
export default function InvitationError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorScreen
      fullScreen={false}
      title="Votre invitation arrive… · Your invitation is on its way…"
      text={
        <>
          <p>
            Elle n&apos;a pas pu s&apos;afficher, sans doute à cause du réseau.
            Vérifiez votre connexion puis réessayez.
          </p>
          <p className="mt-2" lang="en">
            It could not load, probably because of the network. Check your
            connection and try again.
          </p>
        </>
      }
      actions={
        <button type="button" onClick={() => retry()} className={primaryBtn}>
          Réessayer · Try again
        </button>
      }
    />
  );
}
