"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MANAGERS, isUuid, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { planAllows } from "@/lib/plan-features";
import { allowedSeats } from "@/lib/scan/server";

export type SeatState = { error?: string; ok?: boolean } | undefined;

async function guard(eventId: string) {
  await requireEventRole(eventId, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: { plan: true },
  });
  if (!planAllows(event.plan, "seating"))
    throw new Error("Plan de table réservé aux forfaits Standard et Premium.");
}

function refresh(eventId: string) {
  revalidatePath(`/evenements/${eventId}/tables`);
  revalidatePath(`/evenements/${eventId}/invites`);
}

const tableSchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(40),
  capacity: z.coerce.number().int().min(1, "Au moins 1 place").max(500),
  shape: z.enum(["ROUND", "RECT"]),
});

export async function saveTable(
  eventId: string,
  tableId: string | null,
  _prev: SeatState,
  formData: FormData,
): Promise<SeatState> {
  await guard(eventId);
  const parsed = tableSchema.safeParse({
    name: formData.get("name"),
    capacity: formData.get("capacity"),
    shape: formData.get("shape") ?? "ROUND",
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Table invalide." };
  if (tableId) {
    if (!isUuid(tableId)) return { error: "Table inconnue." };
    await db.seatingTable.updateMany({
      where: { id: tableId, eventId },
      data: parsed.data,
    });
  } else {
    await db.seatingTable.create({ data: { ...parsed.data, eventId } });
  }
  refresh(eventId);
  return { ok: true };
}

export async function deleteTable(eventId: string, tableId: string) {
  await guard(eventId);
  if (!isUuid(tableId)) return;
  // Les invités assis à cette table redeviennent « sans table » (onDelete: SetNull).
  await db.seatingTable.deleteMany({ where: { id: tableId, eventId } });
  refresh(eventId);
}

/** Place un invité à une table (ou le retire si tableId est vide). Refuse au-delà de la capacité. */
export async function seatGuest(
  eventId: string,
  guestId: string,
  formData: FormData,
) {
  await guard(eventId);
  if (!isUuid(guestId)) return;
  const raw = String(formData.get("tableId") ?? "");
  const tableId = raw && isUuid(raw) ? raw : null;
  await db
    .$transaction(async (tx) => {
      const guest = await tx.guest.findFirst({
        where: { id: guestId, eventId },
        select: { seats: true, rsvp: true, rsvpSeats: true },
      });
      if (!guest) return;
      if (tableId) {
        await tx.$queryRaw`select pg_advisory_xact_lock(hashtext(${`table:${tableId}`}))::text as locked`;
        const table = await tx.seatingTable.findFirst({
          where: { id: tableId, eventId },
          select: {
            capacity: true,
            guests: {
              where: { id: { not: guestId } },
              select: { seats: true, rsvp: true, rsvpSeats: true },
            },
          },
        });
        if (!table) return;
        const used = table.guests.reduce((n, g) => n + allowedSeats(g), 0);
        if (used + allowedSeats(guest) > table.capacity)
          throw new Error("TABLE_FULL");
      }
      await tx.guest.updateMany({
        where: { id: guestId, eventId },
        data: { tableId },
      });
    })
    .catch((e) => {
      if ((e as Error).message !== "TABLE_FULL") throw e;
    });
  refresh(eventId);
}

/**
 * Placement automatique : les invités sans table (hors refus) sont placés par catégorie,
 * en gardant chaque catégorie groupée autant que possible et sans dépasser les capacités.
 */
export async function autoSeat(eventId: string) {
  await guard(eventId);
  await db.$transaction(
    async (tx) => {
      await tx.$queryRaw`select pg_advisory_xact_lock(hashtext(${`seating:${eventId}`}))::text as locked`;
      const tables = await tx.seatingTable.findMany({
        where: { eventId },
        orderBy: { name: "asc" },
        select: {
          id: true,
          capacity: true,
          guests: { select: { seats: true, rsvp: true, rsvpSeats: true } },
        },
      });
      const free = new Map(
        tables.map((t) => [
          t.id,
          t.capacity - t.guests.reduce((n, g) => n + allowedSeats(g), 0),
        ]),
      );
      const guests = await tx.guest.findMany({
        where: { eventId, tableId: null, rsvp: { not: "NO" } },
        select: {
          id: true,
          category: true,
          seats: true,
          rsvp: true,
          rsvpSeats: true,
        },
      });
      // Grandes catégories d'abord, puis grands foyers d'abord (meilleur remplissage).
      const byCategory = new Map<string, typeof guests>();
      for (const g of guests) {
        const key = g.category ?? "";
        byCategory.set(key, [...(byCategory.get(key) ?? []), g]);
      }
      const groups = [...byCategory.values()].sort(
        (a, b) => b.length - a.length,
      );
      for (const group of groups) {
        group.sort((a, b) => allowedSeats(b) - allowedSeats(a));
        let current: string | null = null;
        for (const g of group) {
          const need = allowedSeats(g);
          // Rester à la table de la catégorie tant qu'elle a de la place, sinon la suivante.
          if (!current || (free.get(current) ?? 0) < need)
            current =
              tables.find((t) => (free.get(t.id) ?? 0) >= need)?.id ?? null;
          if (!current) continue;
          free.set(current, (free.get(current) ?? 0) - need);
          await tx.guest.updateMany({
            where: { id: g.id, eventId, tableId: null },
            data: { tableId: current },
          });
        }
      }
    },
    { maxWait: 10_000, timeout: 30_000 },
  );
  refresh(eventId);
}
