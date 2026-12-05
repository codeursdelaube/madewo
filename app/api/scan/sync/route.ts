import { z } from "zod";
import { authorizeScan, deviceScanSchema, json } from "@/lib/scan/api";
import { arrivals, recordScan } from "@/lib/scan/server";

const schema = z.object({
  subEventId: z.uuid(),
  scans: z.array(deviceScanSchema).min(1).max(500),
});

/** Synchronisation des scans faits hors ligne (idempotente par clientId, dans l'ordre chronologique). */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 400);
  const { subEventId } = parsed.data;
  const auth = await authorizeScan(subEventId);
  if (auth.error) return auth.error;
  const scans = parsed.data.scans
    .filter((s) => s.subEventId === subEventId)
    .sort((a, b) => a.scannedAt.localeCompare(b.scannedAt));
  const synced: string[] = [];
  let conflicts = 0;
  for (const s of scans) {
    const outcome = await recordScan(s, auth.user.id, auth.sub);
    if (outcome.conflict) conflicts++;
    synced.push(s.clientId);
  }
  return json({ synced, conflicts, arrivals: await arrivals(subEventId) });
}
