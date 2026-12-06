/** Décision de scan SANS réseau, à partir du manifeste « Préparer le jour J ». */
import { parseQr, verifyQrSignature } from "@/lib/qr/token";
import type { Manifest, ScanOutcome } from "@/lib/scan/types";

export async function decideLocally(
  m: Manifest,
  raw: string,
): Promise<ScanOutcome> {
  let guest: Manifest["guests"][number] | undefined;
  if (raw.startsWith("manual:")) {
    guest = m.guests.find((g) => g.id === raw.slice(7));
    if (!guest) return { result: "INVALID" };
  } else {
    const qr = parseQr(raw);
    if (!qr) return { result: "INVALID" };
    // Un autre événement : impossible de vérifier sa signature hors ligne.
    if (qr.eventCode !== m.event.code) return { result: "WRONG_EVENT" };
    if (
      qr.version !== m.event.qrVersion ||
      !(await verifyQrSignature(m.event.key, qr))
    )
      return { result: "INVALID" };
    guest = m.guests.find((g) => g.code === qr.guestCode);
    if (!guest) return { result: "INVALID" };
  }
  const info = {
    id: guest.id,
    name: guest.name,
    seats: guest.seats,
    category: guest.category,
    table: guest.table ?? null,
  };
  if (!guest.subEventIds.includes(m.subEventId)) {
    return {
      result: "NOT_ALLOWED",
      guest: info,
      allowed: guest.subEventIds.map((id) => m.subEvents[id]).filter(Boolean),
    };
  }
  const remaining = guest.seats - guest.admitted;
  if (remaining <= 0)
    return {
      result: "ALREADY_FULL",
      guest: info,
      remaining: 0,
      firstScan: guest.firstScan ?? undefined,
    };
  return { result: "ADMITTED", guest: info, seatsIn: remaining, remaining: 0 };
}

/** Met à jour le manifeste local après une admission (pour refuser un 2e passage hors ligne). */
export function applyAdmission(
  m: Manifest,
  outcome: ScanOutcome,
  agentLabel: string,
): Manifest {
  if (outcome.result !== "ADMITTED" || !outcome.guest) return m;
  return {
    ...m,
    guests: m.guests.map((g) =>
      g.id === outcome.guest!.id
        ? {
            ...g,
            admitted: g.admitted + (outcome.seatsIn ?? 0),
            firstScan: g.firstScan ?? {
              at: new Date().toISOString(),
              by: agentLabel,
            },
          }
        : g,
    ),
  };
}
