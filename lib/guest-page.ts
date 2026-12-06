import "server-only";

import { cache } from "react";
import { db } from "@/lib/db";

export function isGuestToken(token: string) {
  return /^[A-Za-z0-9_-]{22,64}$/.test(token);
}

/** Invité + événement pour la page publique. null si lien invalide ou événement non actif. */
export const loadGuestByToken = cache(async (token: string) => {
  if (!isGuestToken(token)) return null;
  const guest = await db.guest.findUnique({
    where: { token },
    include: {
      access: { include: { subEvent: true } },
      table: { select: { name: true } },
      event: {
        select: {
          id: true,
          shortCode: true,
          qrSecretVersion: true,
          title: true,
          partnerOneName: true,
          partnerTwoName: true,
          city: true,
          status: true,
          plan: true,
          slug: true,
          timezone: true,
          rsvpDeadline: true,
          locale: true,
          potEnabled: true,
          // La carte publiée ; à défaut, la dernière carte enregistrée (avec sa photo) :
          // un couple qui a oublié de « publier » ne doit pas envoyer une carte sans photo.
          cards: {
            orderBy: [{ isPublished: "desc" }, { updatedAt: "desc" }],
            take: 1,
            select: {
              id: true,
              templateKey: true,
              texts: true,
              renders: true,
              portraitUrl: true,
              updatedAt: true,
            },
          },
        },
      },
    },
  });
  if (!guest || guest.event.status !== "ACTIVE") return null;
  const subEvents = guest.access
    .map((a) => a.subEvent)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const rsvpClosed = Boolean(
    guest.event.rsvpDeadline && guest.event.rsvpDeadline.getTime() < Date.now(),
  );
  return { guest, event: guest.event, subEvents, rsvpClosed };
});
