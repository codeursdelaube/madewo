import "server-only";

import { db } from "@/lib/db";
import { shortCode } from "@/lib/ids";

/** Invités qu'on peut préparer avant d'activer un forfait. */
/** En brouillon, on prépare au plus autant d'invités que l'offre gratuite. */
export const DRAFT_GUEST_LIMIT = 20;

export function guestCapacity(event: { status: string; guestLimit: number }) {
  return event.status === "DRAFT"
    ? Math.max(DRAFT_GUEST_LIMIT, event.guestLimit)
    : event.guestLimit;
}

/** Génère n codes courts invités inédits pour l'événement. */
export async function freshGuestCodes(eventId: string, n: number) {
  const existing = new Set(
    (
      await db.guest.findMany({
        where: { eventId },
        select: { shortCode: true },
      })
    ).map((g) => g.shortCode),
  );
  const out: string[] = [];
  while (out.length < n) {
    const c = shortCode(6);
    if (!existing.has(c)) {
      existing.add(c);
      out.push(c);
    }
  }
  return out;
}

export const CATEGORIES = [
  "Famille mariée",
  "Famille marié",
  "Amis",
  "Collègues",
  "Église",
  "VIP",
] as const;
