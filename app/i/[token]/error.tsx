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
      title="Votre invitation arrive…"
      text={
        <p>
          Elle n&apos;a pas pu s&apos;afficher, sans doute à cause du réseau.
          Vérifiez votre connexion puis réessayez.
        </p>
      }
      actions={
        <button type="button" onClick={() => retry()} className={primaryBtn}>
          Réessayer
        </button>
      }
    />
  );
}
