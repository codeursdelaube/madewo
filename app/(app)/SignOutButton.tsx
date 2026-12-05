"use client";

import { forgetOfflineGuestLists } from "@/lib/scanner/idb";
import { signOut } from "./actions";

/**
 * Déconnexion : efface d'abord les listes d'invités gardées hors ligne pour le scanner
 * (et les pages en cache), pour qu'un téléphone prêté ne garde rien de l'événement.
 * Les scans non encore synchronisés sont conservés : ils partiront à la prochaine connexion.
 */
export function SignOutButton() {
  async function action() {
    await forgetOfflineGuestLists().catch(() => undefined);
    await signOut();
  }
  return (
    <form action={action}>
      <button type="submit" className="w-full text-left">
        Se déconnecter
      </button>
    </form>
  );
}
