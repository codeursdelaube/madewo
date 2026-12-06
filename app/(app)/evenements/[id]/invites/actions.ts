"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { csvToGuestRows } from "@/lib/csv";
import { db } from "@/lib/db";
import { freshGuestCodes, guestCapacity } from "@/lib/guests";
import { guestToken } from "@/lib/ids";
import { toE164 } from "@/lib/phone";

export type GuestFormState =
  | { error?: string; fieldErrors?: Record<string, string>; ok?: string }
  | undefined;
export type ImportState =
  | {
      error?: string;
      added?: number;
      duplicates?: number;
      invalid?: { line: number; reason: string }[];
      overLimit?: number;
    }
  | undefined;

const guestSchema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(100),
  phone: z.string().nullable(),
  category: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || null),
  seats: z.coerce
    .number()
    .int()
    .min(1, "Au moins 1 place")
    .max(20, "20 places maximum"),
  notes: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => v || null),
  subEventIds: z.array(z.uuid()).min(1, "Choisissez au moins une cérémonie"),
});

function readGuest(formData: FormData) {
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone
    ? toE164(rawPhone, String(formData.get("country") ?? "+228"))
    : null;
  return {
    phoneInvalid: Boolean(rawPhone) && !phone,
    parsed: guestSchema.safeParse({
      name: formData.get("name"),
      phone,
      category: formData.get("category") ?? undefined,
      seats: formData.get("seats") ?? 1,
      notes: formData.get("notes") ?? undefined,
      subEventIds: formData.getAll("subEventIds").map(String),
    }),
  };
}

async function validSubEvents(eventId: string, ids: string[]) {
  const subs = await db.subEvent.findMany({
    where: { eventId, id: { in: ids } },
    select: { id: true },
  });
  return subs.map((s) => s.id);
}

function errorsOf(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const i of error.issues) fieldErrors[String(i.path[0])] ??= i.message;
  return { error: "Vérifiez les champs signalés.", fieldErrors };
}

export async function saveGuest(
  eventId: string,
  guestId: string | null,
  _prev: GuestFormState,
  formData: FormData,
): Promise<GuestFormState> {
  await requireEventRole(eventId, MANAGERS);
  const { parsed, phoneInvalid } = readGuest(formData);
  if (phoneInvalid)
    return {
      error: "Vérifiez les champs signalés.",
      fieldErrors: { phone: "Numéro invalide" },
    };
  if (!parsed.success) return errorsOf(parsed.error);
  const g = parsed.data;
  const subEventIds = await validSubEvents(eventId, g.subEventIds);
  if (!subEventIds.length) return { error: "Cérémonie inconnue." };

  if (g.phone) {
    const dup = await db.guest.findFirst({
      where: {
        eventId,
        phone: g.phone,
        NOT: guestId ? { id: guestId } : undefined,
      },
      select: { name: true },
    });
    if (dup)
      return {
        error: `Ce numéro est déjà utilisé par « ${dup.name} ».`,
        fieldErrors: { phone: "Numéro déjà dans la liste" },
      };
  }

  if (guestId) {
    await db.$transaction([
      db.guest.updateMany({
        where: { id: guestId, eventId },
        data: {
          name: g.name,
          phone: g.phone,
          category: g.category,
          seats: g.seats,
          notes: g.notes,
        },
      }),
      db.guestAccess.deleteMany({ where: { guestId, subEvent: { eventId } } }),
      db.guestAccess.createMany({
        data: subEventIds.map((subEventId) => ({ guestId, subEventId })),
      }),
    ]);
  } else {
    const event = await db.event.findUniqueOrThrow({
      where: { id: eventId },
      select: {
        status: true,
        guestLimit: true,
        _count: { select: { guests: true } },
      },
    });
    if (event._count.guests >= guestCapacity(event)) {
      return {
        error:
          event.status === "DRAFT"
            ? "Limite du brouillon atteinte : activez un forfait pour ajouter plus d'invités."
            : "Limite de votre forfait atteinte : passez au forfait supérieur.",
      };
    }
    const [code] = await freshGuestCodes(eventId, 1);
    await db.guest.create({
      data: {
        eventId,
        shortCode: code,
        token: guestToken(),
        name: g.name,
        phone: g.phone,
        category: g.category,
        seats: g.seats,
        notes: g.notes,
        access: { create: subEventIds.map((subEventId) => ({ subEventId })) },
      },
    });
  }
  revalidatePath(`/evenements/${eventId}/invites`);
  if (guestId) redirect(`/evenements/${eventId}/invites`);
  return { ok: `${g.name} ajouté(e).` };
}

export async function deleteGuest(eventId: string, guestId: string) {
  await requireEventRole(eventId, MANAGERS);
  await db.guest.deleteMany({ where: { id: guestId, eventId } });
  revalidatePath(`/evenements/${eventId}/invites`);
  redirect(`/evenements/${eventId}/invites`);
}

/** Nouveau lien personnel (l'ancien cesse de fonctionner). */
export async function resetGuestLink(eventId: string, guestId: string) {
  await requireEventRole(eventId, MANAGERS);
  await db.guest.updateMany({
    where: { id: guestId, eventId },
    data: { token: guestToken(), invitedAt: null },
  });
  revalidatePath(`/evenements/${eventId}/invites`);
}

export async function markInvited(eventId: string, guestId: string) {
  await requireEventRole(eventId, MANAGERS);
  await db.guest.updateMany({
    where: { id: guestId, eventId },
    data: { invitedAt: new Date() },
  });
  revalidatePath(`/evenements/${eventId}/invites`);
}

const MAX_IMPORT = 1000;

export async function importGuests(
  eventId: string,
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  await requireEventRole(eventId, MANAGERS);
  const file = formData.get("file");
  let text = String(formData.get("text") ?? "");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1_000_000)
      return { error: "Fichier trop lourd (1 Mo maximum)." };
    text = await file.text();
  }
  const country = String(formData.get("country") ?? "+228");
  const rows = csvToGuestRows(text);
  if (!rows.length)
    return {
      error:
        "Aucune ligne trouvée. Collez une liste ou choisissez un fichier CSV.",
    };
  if (rows.length > MAX_IMPORT)
    return { error: `${MAX_IMPORT} lignes maximum par import.` };

  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: {
      status: true,
      guestLimit: true,
      subEvents: { select: { id: true } },
      guests: { select: { phone: true } },
    },
  });
  const known = new Set(event.guests.map((g) => g.phone).filter(Boolean));
  const invalid: { line: number; reason: string }[] = [];
  let duplicates = 0;
  const accepted: {
    name: string;
    phone: string | null;
    category: string | null;
    seats: number;
  }[] = [];

  for (const r of rows) {
    if (r.name.length < 2) {
      invalid.push({ line: r.line, reason: "nom manquant" });
      continue;
    }
    const phone = r.phone ? toE164(r.phone, country) : null;
    if (r.phone && !phone) {
      invalid.push({ line: r.line, reason: `numéro invalide (${r.phone})` });
      continue;
    }
    if (phone && known.has(phone)) {
      duplicates++;
      continue;
    }
    if (phone) known.add(phone);
    const seats = Math.min(20, Math.max(1, Number.parseInt(r.seats, 10) || 1));
    accepted.push({
      name: r.name.slice(0, 100),
      phone,
      category: r.category.slice(0, 40) || null,
      seats,
    });
  }

  const room = Math.max(0, guestCapacity(event) - event.guests.length);
  const toCreate = accepted.slice(0, room);
  const overLimit = accepted.length - toCreate.length;
  if (toCreate.length) {
    const codes = await freshGuestCodes(eventId, toCreate.length);
    const data = toCreate.map((g, i) => ({
      id: crypto.randomUUID(),
      eventId,
      shortCode: codes[i],
      token: guestToken(),
      ...g,
    }));
    const allSubs = event.subEvents.map((s) => s.id);
    await db.$transaction([
      db.guest.createMany({ data }),
      db.guestAccess.createMany({
        data: data.flatMap((g) =>
          allSubs.map((subEventId) => ({ guestId: g.id, subEventId })),
        ),
      }),
    ]);
  }
  revalidatePath(`/evenements/${eventId}/invites`);
  return {
    added: toCreate.length,
    duplicates,
    invalid: invalid.slice(0, 50),
    overLimit,
  };
}

/** Langue des invitations (page invité, message WhatsApp, calendrier). */
export async function setInvitationLocale(eventId: string, formData: FormData) {
  await requireEventRole(eventId, MANAGERS);
  const locale = z.enum(["fr", "en"]).safeParse(formData.get("locale"));
  if (!locale.success) return;
  await db.event.update({
    where: { id: eventId },
    data: { locale: locale.data },
  });
  revalidatePath(`/evenements/${eventId}`, "layout");
}

/** Envoi automatique d'un lot d'invitations (Premium, serveur WhatsApp configuré). */
export async function autoSendInvitations(eventId: string) {
  await requireEventRole(eventId, MANAGERS);
  const { sendInvitationBatch } = await import("@/lib/whatsapp-auto/jobs");
  try {
    const result = await sendInvitationBatch(eventId, 5);
    revalidatePath(`/evenements/${eventId}/invites`);
    return { ok: true as const, ...result };
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
}

/** Active ou coupe les rappels automatiques (propriétaire ou coorganisateur). */
export async function setAutoReminders(eventId: string, formData: FormData) {
  await requireEventRole(eventId, MANAGERS);
  await db.event.update({
    where: { id: eventId },
    data: { autoReminders: formData.get("enabled") === "on" },
  });
  revalidatePath(`/evenements/${eventId}/invites/envoi`);
}
