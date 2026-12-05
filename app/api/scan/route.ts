import { authorizeScan, deviceScanSchema, json } from "@/lib/scan/api";
import { arrivals, recordScan } from "@/lib/scan/server";

/** Scan en ligne : décision du serveur (fait foi entre plusieurs portes). */
export async function POST(request: Request) {
  const parsed = deviceScanSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return json({ error: "bad_request" }, 400);
  const auth = await authorizeScan(parsed.data.subEventId);
  if (auth.error) return auth.error;
  const outcome = await recordScan(parsed.data, auth.user.id, auth.sub);
  return json({ outcome, arrivals: await arrivals(auth.sub.id) });
}
