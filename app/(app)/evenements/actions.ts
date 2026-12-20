"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FEATURES } from "@/config/features";
import { ADDONS, PLANS, type PlanKey } from "@/config/plans";
import {
  MANAGERS,
  OWNER_ONLY,
  requireEventRole,
  requireUser,
} from "@/lib/auth";
import { compPremiumFields, isCompPremium } from "@/lib/comp-premium";
import { TIMEZONES, zonedToUtc } from "@/lib/dates";
import { db } from "@/lib/db";
import { SUB_EVENT_KINDS, WEDDING_TYPES } from "@/lib/events";
import { eventSlug, guestToken, shortCode } from "@/lib/ids";
import { getPaymentProvider } from "@/lib/payments";
import {
  openCheckout,
  planEntitlements,
  type PaymentMetadata,
} from "@/lib/payments/process";
import { e164Schema, toE164 } from "@/lib/phone";
import { requestOrigin } from "@/lib/request";

const PAST_DATE_ERROR = "La date ne peut pas être antérieure à aujourd'hui.";

export type FormState =
  { error?: string; fieldErrors?: Record<string, string> } | undefined;

const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Date et heure requises");
const timezone = z.enum(TIMEZONES.map((t) => t.value) as [string, ...string[]]);

function isHttpUrl(value: string) {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

const subEventSchema = z.object({
  kind: z.enum(Object.keys(SUB_EVENT_KINDS) as [string, ...string[]]),
  name: z.string().trim().min(2, "Nom requis").max(80),
  startsAt: localDateTime,
  venueName: z.string().trim().min(2, "Lieu requis").max(120),
  address: z.string().trim().min(2, "Adresse requise").max(200),
  mapsUrl: z
    .union([
      z.literal(""),
      z
        .url("Lien de carte invalide")
        .max(500)
        .refine(isHttpUrl, "Le lien doit commencer par https:// ou http://"),
    ])
    .optional(),
  dressCode: z.string().trim().max(120).optional(),
});

const createEventSchema = z.object({
  partnerOneName: z.string().trim().min(2, "Prénom requis").max(60),
  partnerTwoName: z.string().trim().min(2, "Prénom requis").max(60),
  city: z.string().trim().min(2, "Ville requise").max(80),
  weddingType: z.enum(Object.keys(WEDDING_TYPES) as [string, ...string[]]),
  timezone,
  subEvents: z
    .array(subEventSchema)
    .min(1, "Ajoutez au moins une cérémonie")
    .max(8),
});

function flatten(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { error: "Vérifiez les champs signalés.", fieldErrors };
}

export async function createEvent(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser("/evenements/nouveau");
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { error: "Données invalides." };
  }
  const parsed = createEventSchema.safeParse(raw);
  if (!parsed.success) return flatten(parsed.error);
  const data = parsed.data;

  const withUtc = data.subEvents.map((s) => ({
    ...s,
    startsAtUtc: zonedToUtc(s.startsAt, data.timezone),
  }));
  // Une cérémonie ne peut pas être fixée avant le moment de la création.
  const now = Date.now();
  const past: Record<string, string> = {};
  withUtc.forEach((s, i) => {
    if (s.startsAtUtc.getTime() < now)
      past[`subEvents.${i}.startsAt`] = PAST_DATE_ERROR;
  });
  if (Object.keys(past).length)
    return { error: PAST_DATE_ERROR, fieldErrors: past };
  const subEvents = withUtc.sort(
    (a, b) => a.startsAtUtc.getTime() - b.startsAtUtc.getTime(),
  );

  let eventId = "";
  for (let attempt = 0; attempt < 3 && !eventId; attempt++) {
    try {
      const event = await db.event.create({
        data: {
          slug: eventSlug(data.partnerOneName, data.partnerTwoName),
          shortCode: shortCode(8),
          title: `${data.partnerOneName} & ${data.partnerTwoName}`,
          partnerOneName: data.partnerOneName,
          partnerTwoName: data.partnerTwoName,
          city: data.city,
          weddingType: data.weddingType,
          timezone: data.timezone,
          createdById: user.id,
          // Compte Premium offert : mariage actif en Premium dès sa création.
          ...(isCompPremium(user.email) ? compPremiumFields() : {}),
          members: { create: { profileId: user.id, role: "OWNER" } },
          subEvents: {
            create: subEvents.map((s, i) => ({
              kind: s.kind,
              name: s.name,
              startsAt: s.startsAtUtc,
              venueName: s.venueName,
              address: s.address,
              mapsUrl: s.mapsUrl || null,
              dressCode: s.dressCode || null,
              position: i,
            })),
          },
        },
        select: { id: true },
      });
      eventId = event.id;
    } catch (e) {
      // Collision (très improbable) sur slug/shortCode : on réessaie.
      if (attempt === 2) throw e;
    }
  }
  revalidatePath("/tableau-de-bord");
  redirect(`/evenements/${eventId}`);
}

/* ── Sous-événements ─────────────────────────────────────────────────────── */

export async function saveSubEvent(
  eventId: string,
  subEventId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireEventRole(eventId, MANAGERS);
  const parsed = subEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return flatten(parsed.error);
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { timezone: true },
  });
  const s = parsed.data;
  const startsAt = zonedToUtc(s.startsAt, event.timezone);
  if (startsAt.getTime() < Date.now()) {
    // En modification, on tolère une date déjà passée si elle n'a pas changé.
    const existing = subEventId
      ? await db.subEvent.findFirst({
          where: { id: subEventId, eventId },
          select: { startsAt: true },
        })
      : null;
    if (!existing || existing.startsAt.getTime() !== startsAt.getTime()) {
      return {
        error: PAST_DATE_ERROR,
        fieldErrors: { startsAt: PAST_DATE_ERROR },
      };
    }
  }
  const data = {
    kind: s.kind,
    name: s.name,
    startsAt,
    venueName: s.venueName,
    address: s.address,
    mapsUrl: s.mapsUrl || null,
    dressCode: s.dressCode || null,
  };
  if (subEventId) {
    await db.subEvent.updateMany({ where: { id: subEventId, eventId }, data });
  } else {
    const count = await db.subEvent.count({ where: { eventId } });
    if (count >= 8) return { error: "8 cérémonies maximum." };
    await db.subEvent.create({ data: { ...data, eventId, position: count } });
  }
  revalidatePath(`/evenements/${eventId}`);
  redirect(`/evenements/${eventId}`);
}

export async function deleteSubEvent(eventId: string, subEventId: string) {
  await requireEventRole(eventId, MANAGERS);
  const count = await db.subEvent.count({ where: { eventId } });
  if (count <= 1) return;
  await db.subEvent.deleteMany({ where: { id: subEventId, eventId } });
  revalidatePath(`/evenements/${eventId}`);
}

/* ── Paiement du forfait (fournisseur actif, simulé pour l'instant) ──────── */

const checkoutSchema = z.object({
  plan: z.enum(PLANS.map((p) => p.key) as [PlanKey, ...PlanKey[]]),
  phone: e164Schema,
});

export async function startPlanCheckout(
  eventId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { user } = await requireEventRole(eventId, OWNER_ONLY);

  // Offre gratuite : activée sans paiement, si la liste tient dans la limite.
  if (formData.get("plan") === "GRATUIT") {
    const free = PLANS.find((p) => p.key === "GRATUIT")!;
    const event = await db.event.findUniqueOrThrow({
      where: { id: eventId },
      select: {
        status: true,
        plan: true,
        _count: { select: { guests: true } },
      },
    });
    if (event.plan || event.status !== "DRAFT")
      return { error: "Un forfait est déjà actif sur ce mariage." };
    if (event._count.guests > free.guestLimit!)
      return {
        error: `L'offre gratuite est limitée à ${free.guestLimit} invités : retirez-en ou choisissez un forfait.`,
      };
    const ent = planEntitlements("GRATUIT");
    // Conditionnel sur DRAFT : deux clics simultanés n'activent qu'une fois.
    await db.event.updateMany({
      where: { id: eventId, status: "DRAFT", plan: null },
      data: {
        status: "ACTIVE",
        plan: "GRATUIT",
        guestLimit: ent.guestLimit,
        aiQuota: ent.aiQuota,
        activatedAt: new Date(),
      },
    });
    revalidatePath(`/evenements/${eventId}`, "layout");
    redirect(`/evenements/${eventId}`);
  }

  const phone =
    toE164(
      String(formData.get("phone") ?? ""),
      String(formData.get("country") ?? "+228"),
    ) ?? "";
  const parsed = checkoutSchema.safeParse({
    plan: formData.get("plan"),
    phone,
  });
  if (!parsed.success) return flatten(parsed.error);

  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { plan: true, title: true },
  });
  const target = PLANS.find((p) => p.key === parsed.data.plan)!;
  const current = event.plan ? PLANS.find((p) => p.key === event.plan) : null;
  if (current && current.price >= target.price)
    return { error: "Ce forfait est déjà actif ou inférieur au vôtre." };
  // Montée en gamme : on ne paie que la différence.
  const amount = target.price - (current?.price ?? 0);
  if (!Number.isSafeInteger(amount) || amount <= 0)
    return { error: "Montant invalide." };

  const provider = getPaymentProvider();
  const providerRef = `mdw_${guestToken()}`;
  const metadata: PaymentMetadata = { type: "PLAN", plan: target.key };
  const origin = await requestOrigin();
  const checkoutUrl = await openCheckout({
    provider,
    lockKey: `checkout:${eventId}`,
    sameAs: {
      eventId,
      kind: "PLAN",
      amount,
      metadata: { path: ["plan"], equals: target.key },
    },
    payment: { eventId, kind: "PLAN", amount, currency: "XOF", metadata },
    providerRef,
    checkout: {
      amount,
      currency: "XOF",
      description: `Madéwo — forfait ${target.name} — ${event.title}`,
      customerPhone: parsed.data.phone,
      customerName: user.user_metadata?.full_name as string | undefined,
      customerEmail: user.email,
      returnUrl: `${origin}/evenements/${eventId}/paiement/retour?ref=${encodeURIComponent(providerRef)}`,
      notifyUrl: `${origin}/api/payments/webhook/${provider.name.toLowerCase()}`,
    },
  });
  redirect(checkoutUrl);
}

/* ── Options à l'unité (cagnotte Essentiel, générations IA, invités) ─────── */

const ADDON_KEYS = ADDONS.map((a) => a.key) as [string, ...string[]];

export async function startAddonCheckout(
  eventId: string,
  addonKey: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { user } = await requireEventRole(eventId, OWNER_ONLY);
  const key = z.enum(ADDON_KEYS).safeParse(addonKey);
  const phone =
    toE164(
      String(formData.get("phone") ?? ""),
      String(formData.get("country") ?? "+228"),
    ) ?? "";
  if (!key.success) return { error: "Option inconnue." };
  if (key.data === "POT_ESSENTIEL" && !FEATURES.pot)
    return { error: "La cagnotte sera bientôt disponible." };
  if (!e164Schema.safeParse(phone).success)
    return {
      error: "Numéro invalide.",
      fieldErrors: { phone: "Numéro invalide" },
    };
  const addon = ADDONS.find((a) => a.key === key.data)!;
  if (!Number.isSafeInteger(addon.price) || addon.price <= 0)
    return { error: "Montant invalide." };
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { title: true, status: true },
  });
  if (event.status !== "ACTIVE")
    return { error: "Activez d'abord un forfait." };

  const provider = getPaymentProvider();
  const providerRef = `mdw_${guestToken()}`;
  const metadata: PaymentMetadata = { type: "ADDON", addon: addon.key };
  const origin = await requestOrigin();
  const checkoutUrl = await openCheckout({
    provider,
    lockKey: `checkout:${eventId}`,
    sameAs: {
      eventId,
      kind: "ADDON",
      amount: addon.price,
      metadata: { path: ["addon"], equals: addon.key },
    },
    payment: {
      eventId,
      kind: "ADDON",
      amount: addon.price,
      currency: "XOF",
      metadata,
    },
    providerRef,
    checkout: {
      amount: addon.price,
      currency: "XOF",
      description: `Madéwo — ${addon.label} — ${event.title}`,
      customerPhone: phone,
      customerName: user.user_metadata?.full_name as string | undefined,
      customerEmail: user.email,
      returnUrl: `${origin}/evenements/${eventId}/paiement/retour?ref=${encodeURIComponent(providerRef)}`,
      notifyUrl: `${origin}/api/payments/webhook/${provider.name.toLowerCase()}`,
    },
  });
  redirect(checkoutUrl);
}
