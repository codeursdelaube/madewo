import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/whatsapp-auto/jobs";

export const maxDuration = 300;

/** Tâche planifiée quotidienne (Vercel Cron) : rappels WhatsApp automatiques. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret ?? ""}`;
  if (
    !secret ||
    given.length !== expected.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  )
    return Response.json({ error: "unauthorized" }, { status: 401 });
  const result = await runReminders();
  return Response.json(result);
}
