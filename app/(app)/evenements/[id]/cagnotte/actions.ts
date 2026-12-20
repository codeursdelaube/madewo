"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FEATURES } from "@/config/features";
import { MANAGERS, OWNER_ONLY, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { guestToken } from "@/lib/ids";
import { getPaymentProvider } from "@/lib/payments";
import type { PaymentMetadata } from "@/lib/payments/process";
import { e164Schema, toE164 } from "@/lib/phone";
import { potAllowed, potTotals } from "@/lib/pot";

export type PotState = { error?: string; ok?: string } | undefined;

const optionalInt = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.coerce.number().int().min(0).max(1_000_000_000).nullable(),
);

const potSchema = z.object({
  enabled: z.boolean(),
  title: z.string().trim().min(2, "Titre requis").max(80),
  goalAmount: optionalInt,
  minAmount: z.coerce
    .number()
    .int()
    .min(100, "Minimum 100 FCFA")
    .max(1_000_000),
  showNames: z.boolean(),
  showAmounts: z.boolean(),
  thankYouText: z.string().trim().max(300).optional(),
});

export async function savePot(
  eventId: string,
  _prev: PotState,
  formData: FormData,
): Promise<PotState> {
  await requireEventRole(eventId, MANAGERS);
  if (!FEATURES.pot) return { error: "La cagnotte sera bientôt disponible." };
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { id: true, plan: true },
  });
  if (!(await potAllowed(event)))
    return { error: "La cagnotte n'est pas incluse dans votre forfait." };
  const parsed = potSchema.safeParse({
    enabled: formData.get("enabled") === "on",
    title: formData.get("title"),
    goalAmount: formData.get("goalAmount"),
    minAmount: formData.get("minAmount") || 500,
    showNames: formData.get("showNames") === "on",
    showAmounts: formData.get("showAmounts") === "on",
    thankYouText: formData.get("thankYouText") || undefined,
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Champs invalides." };
  const { enabled, ...pot } = parsed.data;
  const data = { ...pot, thankYouText: pot.thankYouText ?? null };
  await db.$transaction([
    db.pot.upsert({
      where: { eventId },
      create: { eventId, ...data },
      update: data,
    }),
    db.event.update({ where: { id: eventId }, data: { potEnabled: enabled } }),
  ]);
  revalidatePath(`/evenements/${eventId}/cagnotte`);
  return {
    ok: enabled
      ? "Cagnotte activée : elle apparaît sur les pages de vos invités."
      : "Réglages enregistrés (cagnotte désactivée).",
  };
}

/** Versement du disponible sur le compte mobile money des mariés. */
export async function requestPotPayout(
  eventId: string,
  _prev: PotState,
  formData: FormData,
): Promise<PotState> {
  const { user } = await requireEventRole(eventId, OWNER_ONLY);
  if (!FEATURES.pot) return { error: "La cagnotte sera bientôt disponible." };
  const phone =
    toE164(
      String(formData.get("phone") ?? ""),
      String(formData.get("country") ?? "+228"),
    ) ?? "";
  if (!e164Schema.safeParse(phone).success)
    return { error: "Numéro invalide." };
  const pot = await db.pot.findUnique({
    where: { eventId },
    select: { id: true },
  });
  if (!pot) return { error: "Aucune cagnotte." };

  // Verrou applicatif simple : un seul versement en cours à la fois.
  const pending = await db.payment.count({
    where: { eventId, kind: "PAYOUT", status: "PENDING" },
  });
  if (pending) return { error: "Un versement est déjà en cours." };
  const { available } = await potTotals(eventId, pot.id);
  if (!Number.isSafeInteger(available) || available < 1000)
    return {
      error:
        "Il faut au moins 1 000 FCFA disponibles pour demander un versement.",
    };

  const provider = getPaymentProvider();
  const providerRef = `mdw_payout_${guestToken()}`;
  const metadata: PaymentMetadata = {
    type: "PAYOUT",
    phone,
    requestedBy: user.id,
  };
  const payment = await db.payment.create({
    data: {
      eventId,
      kind: "PAYOUT",
      provider: provider.name,
      providerRef,
      amount: available,
      currency: "XOF",
      metadata,
    },
  });
  try {
    const res = await provider.requestPayout({
      amount: available,
      currency: "XOF",
      phone,
      reference: providerRef,
    });
    await db.payment.update({
      where: { id: payment.id },
      data: {
        status: res.status === "FAILED" ? "FAILED" : res.status,
        raw: res,
      },
    });
    revalidatePath(`/evenements/${eventId}/cagnotte`);
    return res.status === "FAILED"
      ? { error: "Le versement a échoué. Réessayez plus tard." }
      : {
          ok:
            res.status === "SUCCESS"
              ? "Versement effectué."
              : "Versement demandé : il arrive sous peu.",
        };
  } catch {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    return { error: "Le versement a échoué. Réessayez plus tard." };
  }
}
