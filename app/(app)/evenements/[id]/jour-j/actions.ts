"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAgentInvite } from "@/lib/agent-invite";
import { MANAGERS, OWNER_ONLY, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export type InviteState = { link?: string; error?: string } | undefined;

export async function createAgentLink(
  eventId: string,
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  await requireEventRole(eventId, MANAGERS);
  const ids = z
    .array(z.uuid())
    .min(1)
    .safeParse(formData.getAll("subEventIds").map(String));
  if (!ids.success) return { error: "Choisissez au moins une cérémonie." };
  const subs = await db.subEvent.findMany({
    where: { eventId, id: { in: ids.data } },
    select: { id: true },
  });
  if (!subs.length) return { error: "Cérémonie inconnue." };
  const { qrSecretVersion } = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { qrSecretVersion: true },
  });
  return {
    link: `${env.appUrl().replace(/\/$/, "")}/scanner/rejoindre/${createAgentInvite(
      eventId,
      subs.map((s) => s.id),
      qrSecretVersion,
    )}`,
  };
}

export async function removeAgent(eventId: string, profileId: string) {
  await requireEventRole(eventId, MANAGERS);
  await db.eventMember.deleteMany({
    where: { eventId, profileId, role: "SCANNER" },
  });
  revalidatePath(`/evenements/${eventId}/jour-j`);
}

/** Révoque tous les QR (fuite, capture d'écran partagée…) : les invités doivent rouvrir leur lien. */
export async function revokeAllQr(eventId: string) {
  await requireEventRole(eventId, OWNER_ONLY);
  await db.event.update({
    where: { id: eventId },
    data: { qrSecretVersion: { increment: 1 } },
  });
  revalidatePath(`/evenements/${eventId}/jour-j`);
}
