import { db } from "@/lib/db";
import { eventKeyFor } from "@/lib/qr/server";
import { authorizeScan, json } from "@/lib/scan/api";
import { allowedSeats } from "@/lib/scan/server";
import { MANIFEST_TTL_MS, type Manifest } from "@/lib/scan/types";

/**
 * « Préparer le jour J » : tout ce qu'il faut pour scanner sans réseau pendant 48 h
 * (liste des invités de l'événement, clé de vérification des QR, passages déjà enregistrés).
 */
export async function GET(request: Request) {
  const subEventId = new URL(request.url).searchParams.get("sub") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(subEventId))
    return json({ error: "bad_request" }, 400);
  const auth = await authorizeScan(subEventId);
  if (auth.error) return auth.error;
  const { sub } = auth;

  const [guests, subEvents, scans] = await Promise.all([
    db.guest.findMany({
      where: { eventId: sub.eventId },
      select: {
        id: true,
        shortCode: true,
        name: true,
        category: true,
        table: { select: { name: true } },
        seats: true,
        rsvp: true,
        rsvpSeats: true,
        access: { select: { subEventId: true } },
      },
    }),
    db.subEvent.findMany({
      where: { eventId: sub.eventId },
      select: { id: true, name: true },
    }),
    db.scan.findMany({
      where: { subEventId, result: "ADMITTED" },
      orderBy: { scannedAt: "asc" },
      select: {
        guestId: true,
        seatsIn: true,
        scannedAt: true,
        scannedBy: true,
      },
    }),
  ]);
  const agents = new Map(
    (
      await db.profile.findMany({
        where: { id: { in: [...new Set(scans.map((s) => s.scannedBy))] } },
        select: { id: true, fullName: true },
      })
    ).map((p) => [p.id, p.fullName || "un agent"]),
  );
  const byGuest = new Map<
    string,
    { admitted: number; first: { at: string; by: string } }
  >();
  for (const s of scans) {
    if (!s.guestId) continue;
    const cur = byGuest.get(s.guestId);
    if (cur) cur.admitted += s.seatsIn;
    else
      byGuest.set(s.guestId, {
        admitted: s.seatsIn,
        first: {
          at: s.scannedAt.toISOString(),
          by: agents.get(s.scannedBy) ?? "un agent",
        },
      });
  }

  const now = Date.now();
  const manifest: Manifest = {
    version: 1,
    subEventId,
    subEventName: sub.name,
    event: {
      id: sub.event.id,
      code: sub.event.shortCode,
      qrVersion: sub.event.qrSecretVersion,
      key: await eventKeyFor(sub.event.id, sub.event.qrSecretVersion),
      title: sub.event.title,
    },
    subEvents: Object.fromEntries(subEvents.map((s) => [s.id, s.name])),
    guests: guests.map((g) => ({
      id: g.id,
      code: g.shortCode,
      name: g.name,
      category: g.category,
      table: g.table?.name ?? null,
      seats: allowedSeats(g),
      subEventIds: g.access.map((a) => a.subEventId),
      admitted: byGuest.get(g.id)?.admitted ?? 0,
      firstScan: byGuest.get(g.id)?.first ?? null,
    })),
    preparedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + MANIFEST_TTL_MS).toISOString(),
  };
  return json(manifest);
}
