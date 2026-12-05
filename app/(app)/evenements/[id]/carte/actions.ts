"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { CARD_TEMPLATES } from "@/lib/cards/templates";
import { db } from "@/lib/db";

const textsSchema = z.object({
  heading: z.string().trim().max(80),
  one: z.string().trim().min(1).max(40),
  two: z.string().trim().min(1).max(40),
  date: z.string().trim().max(60),
  time: z.string().trim().max(60),
  venue: z.string().trim().max(90),
  invite: z.string().trim().max(120),
});

const designSchema = z.object({
  templateKey: z.enum(
    CARD_TEMPLATES.map((t) => t.key) as [string, ...string[]],
  ),
  texts: textsSchema,
});

export async function saveCardDesign(
  eventId: string,
  cardId: string | null,
  input: unknown,
): Promise<{ cardId?: string; error?: string }> {
  await requireEventRole(eventId, MANAGERS);
  const parsed = designSchema.safeParse(input);
  if (!parsed.success)
    return { error: "Textes invalides (vérifiez les longueurs)." };
  const { templateKey, texts } = parsed.data;
  const template = CARD_TEMPLATES.find((t) => t.key === templateKey)!;
  if (template.premium) {
    const event = await db.event.findUniqueOrThrow({
      where: { id: eventId },
      select: { plan: true },
    });
    if (event.plan !== "PREMIUM")
      return { error: "Ce modèle est réservé au forfait Premium." };
  }
  if (cardId) {
    await db.card.updateMany({
      where: { id: cardId, eventId },
      data: { templateKey, texts },
    });
    revalidatePath(`/evenements/${eventId}/carte`);
    return { cardId };
  }
  const card = await db.card.create({
    data: { eventId, templateKey, texts, photoMode: "NO_AI" },
  });
  revalidatePath(`/evenements/${eventId}/carte`);
  return { cardId: card.id };
}

export async function choosePortrait(
  eventId: string,
  cardId: string,
  generationId: string,
) {
  await requireEventRole(eventId, MANAGERS);
  const gen = await db.aiGeneration.findFirst({
    where: { id: generationId, cardId, status: "DONE", card: { eventId } },
    select: { outputUrl: true },
  });
  if (!gen?.outputUrl) return { error: "Variante introuvable." };
  await db.card.update({
    where: { id: cardId },
    data: { portraitUrl: gen.outputUrl },
  });
  revalidatePath(`/evenements/${eventId}/carte`);
  return { ok: true };
}

export async function removePortrait(eventId: string, cardId: string) {
  await requireEventRole(eventId, MANAGERS);
  await db.card.updateMany({
    where: { id: cardId, eventId },
    data: { portraitUrl: null },
  });
  revalidatePath(`/evenements/${eventId}/carte`);
}

export async function setCardPublished(
  eventId: string,
  cardId: string,
  published: boolean,
) {
  await requireEventRole(eventId, MANAGERS);
  await db.$transaction([
    db.card.updateMany({
      where: { eventId, NOT: { id: cardId } },
      data: { isPublished: false },
    }),
    db.card.updateMany({
      where: { id: cardId, eventId },
      data: { isPublished: published },
    }),
  ]);
  revalidatePath(`/evenements/${eventId}/carte`);
}
