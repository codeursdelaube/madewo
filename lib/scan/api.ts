import "server-only";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { scanAccess } from "./server";

export const deviceScanSchema = z.object({
  clientId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  subEventId: z.uuid(),
  qr: z.string().min(1).max(200),
  scannedAt: z.string().max(40),
  deviceId: z.string().min(1).max(64),
  localResult: z
    .enum(["ADMITTED", "ALREADY_FULL", "NOT_ALLOWED", "WRONG_EVENT", "INVALID"])
    .optional(),
  localSeatsIn: z.number().int().min(0).max(20).optional(),
});

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

/** Utilisateur connecté autorisé à scanner ce sous-événement, ou réponse d'erreur. */
export async function authorizeScan(subEventId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: json({ error: "unauthenticated" }, 401) };
  const sub = await scanAccess(user.id, subEventId);
  if (!sub) return { error: json({ error: "forbidden" }, 403) };
  if (sub.event.status !== "ACTIVE")
    return { error: json({ error: "event_not_active" }, 409) };
  return { user, sub };
}
