"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { FEATURES } from "@/config/features";
import { db } from "@/lib/db";
import { loadGuestByToken } from "@/lib/guest-page";
import { guestDictionary } from "@/lib/i18n/guest";
import { planAllows } from "@/lib/plan-features";
import { guestToken } from "@/lib/ids";
import { getPaymentProvider } from "@/lib/payments";
import { openCheckout, type PaymentMetadata } from "@/lib/payments/process";
import { e164Schema, toE164 } from "@/lib/phone";
import { requestOrigin } from "@/lib/request";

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
  if (!data) return { error: guestDictionary("fr").errors.invalidLink };
  const { guest } = data;
  const t = guestDictionary(data.event.locale).errors;
  if (data.rsvpClosed) return { error: t.deadline };
  const parsed = schema.safeParse({
    answer: formData.get("answer"),
    seats: formData.get("seats") ?? 1,
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) return { error: t.invalidAnswer };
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

export type ContributionState = { error?: string } | undefined;

const contributionSchema = z.object({
  amount: z.coerce
    .number()
    .int("Le montant doit être un nombre entier")
    .positive("Le montant doit être positif")
    .min(100, "Montant minimum : 100 FCFA")
    .max(5_000_000, "Montant trop élevé"),
  displayName: z.string().trim().max(60).optional(),
  anonymous: z.boolean(),
  message: z.string().trim().max(300).optional(),
});

/** Contribution à la cagnotte : paiement mobile money, crédité UNIQUEMENT par le webhook. */
export async function startContribution(
  token: string,
  _prev: ContributionState,
  formData: FormData,
): Promise<ContributionState> {
  const data = await loadGuestByToken(token);
  if (!data) return { error: "Ce lien n'est plus valide." };
  const { guest, event } = data;
  const pot =
    FEATURES.pot && event.potEnabled
      ? await db.pot.findUnique({ where: { eventId: event.id } })
      : null;
  if (!pot) return { error: "La cagnotte n'est pas ouverte." };

  const raw = String(
    formData.get("amount") === "custom"
      ? formData.get("customAmount")
      : formData.get("amount"),
  );
  const parsed = contributionSchema.safeParse({
    amount: raw.replace(/\s/g, ""),
    displayName: formData.get("displayName") || undefined,
    anonymous: formData.get("anonymous") === "on",
    message: formData.get("message") || undefined,
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Montant invalide." };
  const { amount, anonymous, message } = parsed.data;
  if (!Number.isSafeInteger(amount) || amount <= 0)
    return { error: "Le montant doit être positif." };
  if (amount < pot.minAmount)
    return { error: `Montant minimum : ${pot.minAmount} FCFA.` };
  const phone =
    toE164(
      String(formData.get("phone") ?? ""),
      String(formData.get("country") ?? "+228"),
    ) ?? "";
  if (!e164Schema.safeParse(phone).success)
    return { error: "Numéro mobile money invalide." };

  const provider = getPaymentProvider();
  const providerRef = `mdw_pot_${guestToken()}`;
  const returnPath = `/i/${token}/cagnotte/merci?ref=${encodeURIComponent(providerRef)}`;
  const metadata: PaymentMetadata & { returnPath: string } = {
    type: "CONTRIBUTION",
    potId: pot.id,
    guestId: guest.id,
    displayName: parsed.data.displayName || guest.name,
    anonymous,
    message: message ?? null,
    returnPath,
  };
  const origin = await requestOrigin();
  const checkoutUrl = await openCheckout({
    provider,
    lockKey: `contribution:${guest.id}`,
    sameAs: {
      eventId: event.id,
      kind: "CONTRIBUTION",
      amount,
      metadata: { path: ["guestId"], equals: guest.id },
    },
    payment: {
      eventId: event.id,
      kind: "CONTRIBUTION",
      amount,
      currency: "XOF",
      metadata,
    },
    providerRef,
    checkout: {
      amount,
      currency: "XOF",
      description: `Cagnotte — ${event.partnerOneName} & ${event.partnerTwoName}`,
      customerPhone: phone,
      customerName: guest.name,
      returnUrl: `${origin}${returnPath}`,
      notifyUrl: `${origin}/api/payments/webhook/${provider.name.toLowerCase()}`,
    },
  });
  redirect(checkoutUrl);
}

export type WishState = { error?: string; ok?: boolean } | undefined;

/** Vœu sur le mur (forfait Premium). Au plus 5 vœux par invité. */
export async function submitWish(
  token: string,
  _prev: WishState,
  formData: FormData,
): Promise<WishState> {
  const data = await loadGuestByToken(token);
  if (!data) return { error: guestDictionary("fr").errors.invalidLink };
  const t = guestDictionary(data.event.locale);
  if (!planAllows(data.event.plan, "souvenirs"))
    return { error: t.errors.invalidLink };
  const text = z
    .string()
    .trim()
    .min(3)
    .max(280)
    .safeParse(formData.get("text"));
  if (!text.success) return { error: t.wall.tooShort };
  const count = await db.wish.count({
    where: { eventId: data.event.id, guestId: data.guest.id },
  });
  if (count >= 5) return { error: t.wall.limit };
  await db.wish.create({
    data: { eventId: data.event.id, guestId: data.guest.id, text: text.data },
  });
  revalidatePath(`/i/${token}`);
  return { ok: true };
}
