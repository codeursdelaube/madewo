import "server-only";

import { isUuid } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { eventKeyFor } from "@/lib/qr/server";
import { parseQr, verifyQrSignature } from "@/lib/qr/token";
import type { DeviceScan, ScanOutcome, ScanResultCode } from "./types";

type Tx = Prisma.TransactionClient;

/** L'utilisateur peut-il scanner ce sous-événement ? (même règle que la fonction SQL can_scan_sub_event) */
export async function scanAccess(profileId: string, subEventId: string) {
  const sub = await db.subEvent.findUnique({
    where: { id: subEventId },
    select: {
      id: true,
      name: true,
      eventId: true,
      event: {
        select: {
          id: true,
          shortCode: true,
          qrSecretVersion: true,
          title: true,
          status: true,
        },
      },
    },
  });
  if (!sub) return null;
  const member = await db.eventMember.findUnique({
    where: { eventId_profileId: { eventId: sub.eventId, profileId } },
    select: { role: true, subEventIds: true },
  });
  if (!member) return null;
  const ok =
    member.role !== "SCANNER" || member.subEventIds.includes(subEventId);
  return ok ? sub : null;
}

export function allowedSeats(g: {
  seats: number;
  rsvp: string;
  rsvpSeats: number | null;
}) {
  return g.rsvp === "YES" && g.rsvpSeats
    ? Math.min(g.rsvpSeats, g.seats)
    : g.seats;
}

/** Identifie l'invité visé par un QR (ou une saisie manuelle). */
async function resolveGuest(
  tx: Tx,
  raw: string,
  sub: {
    eventId: string;
    event: { id: string; shortCode: string; qrSecretVersion: number };
  },
) {
  if (raw.startsWith("manual:")) {
    const id = raw.slice(7);
    if (!isUuid(id)) return { result: "INVALID" as const };
    const guest = await tx.guest.findFirst({
      where: { id, eventId: sub.eventId },
      include: { table: { select: { name: true } } },
    });
    return guest ? { guest } : { result: "INVALID" as const };
  }
  const qr = parseQr(raw);
  if (!qr) return { result: "INVALID" as const };
  // Signature vérifiée avec la clé de l'événement désigné par le QR.
  const target =
    qr.eventCode === sub.event.shortCode
      ? sub.event
      : await tx.event.findUnique({
          where: { shortCode: qr.eventCode },
          select: { id: true, shortCode: true, qrSecretVersion: true },
        });
  if (!target || qr.version !== target.qrSecretVersion)
    return { result: "INVALID" as const };
  if (
    !(await verifyQrSignature(
      await eventKeyFor(target.id, target.qrSecretVersion),
      qr,
    ))
  )
    return { result: "INVALID" as const };
  if (target.id !== sub.event.id) return { result: "WRONG_EVENT" as const };
  const guest = await tx.guest.findUnique({
    include: { table: { select: { name: true } } },
    where: {
      eventId_shortCode: { eventId: sub.eventId, shortCode: qr.guestCode },
    },
  });
  return guest ? { guest } : { result: "INVALID" as const };
}

/**
 * Évalue et enregistre un scan. Ordre : signature → événement → droit à la cérémonie → places.
 * Verrou consultatif par invité : deux portes qui scannent en même temps ne font pas entrer
 * deux fois la même famille. Idempotent par clientId.
 */
export async function recordScan(
  scan: DeviceScan,
  agentId: string,
  sub: NonNullable<Awaited<ReturnType<typeof scanAccess>>>,
): Promise<ScanOutcome> {
  try {
    return await recordScanOnce(scan, agentId, sub);
  } catch (e) {
    // Même scan envoyé deux fois en parallèle (synchro + rejeu) : on renvoie celui enregistré.
    if ((e as { code?: string }).code === "P2002") {
      const stored = await db.scan.findUnique({
        where: { clientId: scan.clientId },
        select: { id: true },
      });
      if (stored)
        return db.$transaction(
          (tx) => outcomeFromStored(tx, stored.id),
          SCAN_TX,
        );
    }
    throw e;
  }
}

/**
 * Délais de transaction : le défaut de Prisma (5 s) est trop court sur un réseau lent
 * le jour J, quand plusieurs agents scannent en même temps derrière le verrou par invité.
 */
const SCAN_TX = { maxWait: 10_000, timeout: 20_000 };

async function recordScanOnce(
  scan: DeviceScan,
  agentId: string,
  sub: NonNullable<Awaited<ReturnType<typeof scanAccess>>>,
): Promise<ScanOutcome> {
  return db.$transaction(async (tx) => {
    const existing = await tx.scan.findUnique({
      where: { clientId: scan.clientId },
    });
    if (existing) return outcomeFromStored(tx, existing.id);

    const resolved = await resolveGuest(tx, scan.qr, sub);
    const scannedAt = safeDate(scan.scannedAt);
    const base = {
      subEventId: sub.id,
      scannedBy: agentId,
      scannedAt,
      deviceId: scan.deviceId.slice(0, 64),
      clientId: scan.clientId,
    };

    if (!("guest" in resolved) || !resolved.guest) {
      const result = (resolved as { result: ScanResultCode }).result;
      await tx.scan.create({ data: { ...base, result, guestId: null } });
      return { result };
    }
    const guest = resolved.guest;
    await tx.$queryRaw`select pg_advisory_xact_lock(hashtext(${guest.id}))::text as locked`;
    const info = {
      id: guest.id,
      name: guest.name,
      seats: allowedSeats(guest),
      category: guest.category,
      table: guest.table?.name ?? null,
    };

    const access = await tx.guestAccess.findMany({
      where: { guestId: guest.id },
      select: { subEventId: true, subEvent: { select: { name: true } } },
    });
    if (!access.some((a) => a.subEventId === sub.id)) {
      await tx.scan.create({
        data: { ...base, result: "NOT_ALLOWED", guestId: guest.id },
      });
      return {
        result: "NOT_ALLOWED",
        guest: info,
        allowed: access.map((a) => a.subEvent.name),
      };
    }

    const prior = await tx.scan.findMany({
      where: { guestId: guest.id, subEventId: sub.id, result: "ADMITTED" },
      orderBy: { scannedAt: "asc" },
      select: { seatsIn: true, scannedAt: true, scannedBy: true },
    });
    const admitted = prior.reduce((n, s) => n + s.seatsIn, 0);
    const remaining = info.seats - admitted;

    // Scan hors ligne déjà « admis » sur l'appareil mais places épuisées ailleurs :
    // on l'enregistre tel quel (la personne est entrée) et on le signale.
    if (remaining <= 0 && scan.localResult === "ADMITTED") {
      const seatsIn = scan.localSeatsIn ?? 1;
      await tx.scan.create({
        data: {
          ...base,
          result: "ADMITTED",
          guestId: guest.id,
          seatsIn,
          conflict: true,
        },
      });
      return {
        result: "ADMITTED",
        guest: info,
        seatsIn,
        remaining: 0,
        conflict: true,
      };
    }
    if (remaining <= 0) {
      await tx.scan.create({
        data: { ...base, result: "ALREADY_FULL", guestId: guest.id },
      });
      const first = prior[0];
      const by = first
        ? await tx.profile.findUnique({
            where: { id: first.scannedBy },
            select: { fullName: true },
          })
        : null;
      return {
        result: "ALREADY_FULL",
        guest: info,
        remaining: 0,
        firstScan: first
          ? {
              at: first.scannedAt.toISOString(),
              by: by?.fullName || "un agent",
            }
          : undefined,
      };
    }
    const seatsIn =
      scan.localResult === "ADMITTED" && scan.localSeatsIn
        ? Math.min(scan.localSeatsIn, remaining)
        : remaining;
    await tx.scan.create({
      data: { ...base, result: "ADMITTED", guestId: guest.id, seatsIn },
    });
    return {
      result: "ADMITTED",
      guest: info,
      seatsIn,
      remaining: remaining - seatsIn,
    };
  }, SCAN_TX);
}

async function outcomeFromStored(tx: Tx, scanId: string): Promise<ScanOutcome> {
  const s = await tx.scan.findUniqueOrThrow({
    where: { id: scanId },
    include: { guest: { include: { table: { select: { name: true } } } } },
  });
  return {
    result: s.result,
    seatsIn: s.seatsIn,
    conflict: s.conflict,
    guest: s.guest
      ? {
          id: s.guest.id,
          name: s.guest.name,
          seats: allowedSeats(s.guest),
          category: s.guest.category,
          table: s.guest.table?.name ?? null,
        }
      : undefined,
  };
}

function safeDate(iso: string) {
  const d = new Date(iso);
  const now = Date.now();
  // Horloge de l'appareil absurde : on garde l'heure serveur.
  return Number.isNaN(d.getTime()) ||
    Math.abs(d.getTime() - now) > 7 * 86_400_000
    ? new Date(now)
    : d;
}

/** Nombre de personnes entrées pour une cérémonie. */
export async function arrivals(subEventId: string) {
  const r = await db.scan.aggregate({
    where: { subEventId, result: "ADMITTED" },
    _sum: { seatsIn: true },
  });
  return r._sum.seatsIn ?? 0;
}

export async function expectedSeats(subEventId: string) {
  const guests = await db.guest.findMany({
    where: { access: { some: { subEventId } }, rsvp: { not: "NO" } },
    select: { seats: true, rsvp: true, rsvpSeats: true },
  });
  return guests.reduce((n, g) => n + allowedSeats(g), 0);
}
