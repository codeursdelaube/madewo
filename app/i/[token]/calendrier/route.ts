import { loadGuestByToken } from "@/lib/guest-page";
import { guestDictionary } from "@/lib/i18n/guest";
import { guestLink } from "@/lib/links";

function ics(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}
/** Échappement RFC 5545 : antislash, point-virgule, virgule ; aucun retour chariot brut. */
function esc(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/[;,]/g, (c) => `\\${c}`)
    .replace(/\r?\n|\r/g, "\\n");
}

/** Fichier .ics (toutes les cérémonies de l'invité, ou une seule avec ?ceremonie=). */
export async function GET(
  request: Request,
  ctx: RouteContext<"/i/[token]/calendrier">,
) {
  const { token } = await ctx.params;
  const data = await loadGuestByToken(token);
  if (!data) return new Response("Introuvable", { status: 404 });
  const only = new URL(request.url).searchParams.get("ceremonie");
  const subs = data.subEvents.filter((s) => !only || s.id === only);
  const cal = guestDictionary(data.event.locale).calendar;
  const now = ics(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Madewo//Invitation//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const s of subs) {
    const end = s.endsAt ?? new Date(s.startsAt.getTime() + 3 * 3600_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${s.id}-${data.guest.id}@madewo`,
      `DTSTAMP:${now}`,
      `DTSTART:${ics(s.startsAt)}`,
      `DTEND:${ics(end)}`,
      `SUMMARY:${esc(cal.summary(s.name, data.event.partnerOneName, data.event.partnerTwoName))}`,
      `LOCATION:${esc(`${s.venueName}, ${s.address}`)}`,
      `DESCRIPTION:${esc(cal.description(guestLink(token)))}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT3H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(s.name)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  const rawName = `mariage-${data.event.partnerOneName}-${data.event.partnerTwoName}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 80);
  const filename = rawName || "mariage";
  return new Response(lines.join("\r\n"), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}.ics"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
