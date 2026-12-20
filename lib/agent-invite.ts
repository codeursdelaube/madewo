import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Lien d'invitation d'agent d'accueil, signé (aucune table) :
 * base64url(JSON {e: eventId, s: subEventIds, v: version des QR, x: expiration}) + "." + HMAC.
 * La version suit event.qrSecretVersion : « Révoquer tous les QR » invalide aussi ces liens.
 */
type Payload = { e: string; s: string[]; v: number; x: number };

function sign(data: string) {
  return createHmac("sha256", env.qrSecret())
    .update(`agent-invite:${data}`)
    .digest("base64url")
    .slice(0, 32);
}

export function createAgentInvite(
  eventId: string,
  subEventIds: string[],
  qrVersion: number,
  ttlDays = 14,
) {
  const data = Buffer.from(
    JSON.stringify({
      e: eventId,
      s: subEventIds,
      v: qrVersion,
      x: Date.now() + ttlDays * 86_400_000,
    } satisfies Payload),
  ).toString("base64url");
  return `${data}.${sign(data)}`;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readAgentInvite(token: string): Payload | null {
  if (!token || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expected = sign(data);
  if (
    sig.length !== expected.length ||
    !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  )
    return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    if (
      typeof p.e !== "string" ||
      !UUID_RE.test(p.e) ||
      !Array.isArray(p.s) ||
      p.s.length > 20 ||
      !p.s.every((id) => typeof id === "string" && UUID_RE.test(id)) ||
      typeof p.v !== "number" ||
      !Number.isInteger(p.v) ||
      p.v < 1 ||
      typeof p.x !== "number" ||
      !Number.isFinite(p.x) ||
      p.x < Date.now()
    )
      return null;
    return p;
  } catch {
    return null;
  }
}
