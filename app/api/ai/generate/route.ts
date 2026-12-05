import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { CULTURE_KEYS, getCulture } from "@/lib/ai/cultures";
import { generateImage } from "@/lib/ai/gemini";
import { portraitPrompt } from "@/lib/ai/prompt";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signedUrl, uploadFile } from "@/lib/storage";

export const maxDuration = 120;

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const schema = z.object({
  eventId: z.uuid(),
  cardId: z.uuid(),
  mode: z.enum(["COUPLE", "SEPARATE", "NO_AI"]),
  culture: z.enum(CULTURE_KEYS).optional(),
  variants: z.coerce.number().int().min(2).max(4).default(2),
  consent: z.literal("on", {
    message: "Le consentement des personnes photographiées est obligatoire.",
  }),
});

function err(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

function asImage(v: FormDataEntryValue | null) {
  return v instanceof File && v.size > 0 ? v : null;
}

/** Portrait IA (2 à 4 variantes) ou photo sans IA. Quota décompté par image générée. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return err("Non connecté", 401);
  const form = await request.formData().catch(() => null);
  if (!form) return err("Formulaire invalide");
  const parsed = schema.safeParse(
    Object.fromEntries(
      [...form.entries()].filter(([, v]) => typeof v === "string"),
    ),
  );
  if (!parsed.success)
    return err(parsed.error.issues[0]?.message ?? "Paramètres invalides");
  const { eventId, cardId, mode, variants } = parsed.data;

  const member = await db.eventMember.findUnique({
    where: { eventId_profileId: { eventId, profileId: user.id } },
    select: { role: true },
  });
  if (!member || member.role === "SCANNER") return err("Accès refusé", 403);
  const card = await db.card.findFirst({
    where: { id: cardId, eventId },
    select: { id: true },
  });
  if (!card) return err("Carte introuvable", 404);

  const photos = [
    asImage(form.get("photo1")),
    asImage(form.get("photo2")),
  ].filter((f): f is File => Boolean(f));
  const needed = mode === "SEPARATE" ? 2 : 1;
  if (photos.length < needed)
    return err(
      mode === "SEPARATE"
        ? "Ajoutez une photo de chacun."
        : "Ajoutez une photo.",
    );
  for (const p of photos) {
    if (!TYPES.includes(p.type))
      return err("Format accepté : JPG, PNG ou WebP.");
    if (p.size > MAX_BYTES) return err("Photo trop lourde (8 Mo maximum).");
  }

  // Mode C : la photo est utilisée telle quelle, sans IA ni quota.
  if (mode === "NO_AI") {
    const path = `${eventId}/portrait-${randomUUID()}.${photos[0].type.split("/")[1]}`;
    await uploadFile("cartes", path, photos[0], photos[0].type);
    await db.card.update({
      where: { id: cardId },
      data: { portraitUrl: path, photoMode: "NO_AI", culture: null },
    });
    return Response.json({ portrait: await signedUrl("cartes", path) });
  }

  const culture = getCulture(parsed.data.culture ?? "");
  if (!culture) return err("Choisissez une culture.");

  // Réserve le quota de façon atomique (pas de dépassement même avec deux onglets).
  const reserved = await db.event.updateMany({
    where: { id: eventId, status: "ACTIVE", aiQuota: { gte: variants } },
    data: { aiQuota: { decrement: variants } },
  });
  if (reserved.count === 0)
    return err(
      "Quota de portraits IA épuisé (ou forfait non activé). Ajoutez des générations depuis la page Forfait.",
      402,
    );

  const sources = await Promise.all(
    photos.map(async (p, i) => {
      const bytes = new Uint8Array(await p.arrayBuffer());
      await uploadFile(
        "photos-source",
        `${eventId}/${cardId}/${randomUUID()}-${i}.${p.type.split("/")[1]}`,
        bytes,
        p.type,
      );
      return { mimeType: p.type, data: Buffer.from(bytes).toString("base64") };
    }),
  );

  const model = env.geminiImageModel();
  const results = await Promise.all(
    Array.from({ length: variants }, async (_, i) => {
      const prompt = portraitPrompt(mode, culture, i);
      const gen = await db.aiGeneration.create({
        data: {
          cardId,
          model,
          prompt,
          status: "RUNNING",
          createdById: user.id,
        },
      });
      try {
        const img = await generateImage(
          prompt,
          sources,
          AbortSignal.timeout(100_000),
        );
        const path = `${eventId}/gen-${gen.id}.${img.mimeType.includes("jpeg") ? "jpg" : "png"}`;
        await uploadFile("cartes", path, img.bytes, img.mimeType);
        await db.aiGeneration.update({
          where: { id: gen.id },
          data: { status: "DONE", outputUrl: path },
        });
        return {
          id: gen.id,
          url: await signedUrl("cartes", path),
          ok: true as const,
        };
      } catch (e) {
        await db.aiGeneration.update({
          where: { id: gen.id },
          data: {
            status: "FAILED",
            error: String((e as Error).message).slice(0, 500),
          },
        });
        return { id: gen.id, url: null, ok: false as const };
      }
    }),
  );

  // Les échecs ne consomment pas de quota.
  const failed = results.filter((r) => !r.ok).length;
  if (failed)
    await db.event.update({
      where: { id: eventId },
      data: { aiQuota: { increment: failed } },
    });
  await db.card.update({
    where: { id: cardId },
    data: { photoMode: mode, culture: culture.key },
  });
  const { aiQuota } = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { aiQuota: true },
  });
  if (!results.some((r) => r.ok))
    return err(
      "La génération a échoué. Aucun quota n'a été décompté ; réessayez avec une photo plus nette.",
      502,
    );
  return Response.json({
    variants: results.filter((r) => r.ok),
    remaining: aiQuota,
  });
}
