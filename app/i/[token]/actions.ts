"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { loadGuestByToken } from "@/lib/guest-page";

export type RsvpState = { error?: string; ok?: boolean } | undefined;

const schema = z.object({
  answer: z.enum(["YES", "NO"]),
  seats: z.coerce.number().int().min(1).max(20),
  message: z.string().trim().max(500).optional(),
});

export async function submitRsvp(
  token: string,
  _prev: RsvpState,
  formData: FormData,
): Promise<RsvpState> {
  const data = await loadGuestByToken(token);
  if (!data) return { error: "Ce lien d'invitation n'est plus valide." };
  const { guest } = data;
  if (data.rsvpClosed) {
    return {
      error:
        "La date limite de réponse est passée. Contactez les mariés directement.",
    };
  }
  const parsed = schema.safeParse({
    answer: formData.get("answer"),
    seats: formData.get("seats") ?? 1,
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) return { error: "Réponse invalide." };
  const { answer, seats, message } = parsed.data;
  await db.guest.update({
    where: { id: guest.id },
    data: {
      rsvp: answer,
      rsvpSeats: answer === "YES" ? Math.min(seats, guest.seats) : 0,
      rsvpMessage: message ?? null,
      respondedAt: new Date(),
    },
  });
  revalidatePath(`/i/${token}`);
  return { ok: true };
}
