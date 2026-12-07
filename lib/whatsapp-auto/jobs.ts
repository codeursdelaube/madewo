import "server-only";

import { formatDate, formatTime } from "@/lib/dates";
import { db } from "@/lib/db";
import { asGuestLocale, guestDictionary, intlLocale } from "@/lib/i18n/guest";
import { guestLink } from "@/lib/links";
import { planAllows } from "@/lib/plan-features";
import { invitationMessage } from "@/lib/whatsapp";
import {
  connectionState,
  sendText,
  spacing,
  whatsappServiceConfigured,
} from "./service";

/** Un envoi resté « en cours » plus longtemps (serveur coupé en plein envoi) est réessayable. */
const STALE_SENDING_MS = 15 * 60_000;

export const NOT_CONNECTED =
  "Le numéro WhatsApp de Madéwo n'est pas connecté pour le moment. Réessayez plus tard, ou utilisez l'envoi en rafale ci-dessous.";

/** Envoi automatique : forfait Premium et serveur WhatsApp configuré. */
export function autoSendAvailable(plan: string | null | undefined) {
  return whatsappServiceConfigured() && planAllows(plan, "souvenirs");
}

/** Enregistre un envoi ; renvoie false si ce message a déjà été envoyé à cet invité. */
async function claim(eventId: string, guestId: string, kind: string) {
  try {
    await db.messageLog.create({
      data: { eventId, guestId, kind, status: "SENDING" },
    });
    return true;
  } catch {
    // Unicité (guestId, kind) : déjà envoyé, ou envoi précédent en échec à réessayer.
    const prev = await db.messageLog.findUnique({
      where: { guestId_kind: { guestId, kind } },
      select: { status: true },
    });
    const stale = new Date(Date.now() - STALE_SENDING_MS);
    const { count } = await db.messageLog.updateMany({
      where: {
        guestId,
        kind,
        OR: [
          { status: "FAILED" },
          { status: "SENDING", createdAt: { lt: stale } },
        ],
      },
      data: { status: "SENDING", error: null, createdAt: new Date() },
    });
    return prev?.status !== "SENT" && count === 1;
  }
}

async function deliver(
  eventId: string,
  guestId: string,
  kind: string,
  phone: string,
  text: string,
) {
  if (!(await claim(eventId, guestId, kind))) return "skipped" as const;
  try {
    await sendText(phone, text);
    await db.messageLog.update({
      where: { guestId_kind: { guestId, kind } },
      data: { status: "SENT" },
    });
    return "sent" as const;
  } catch (e) {
    await db.messageLog.update({
      where: { guestId_kind: { guestId, kind } },
      data: {
        status: "FAILED",
        error: String((e as Error).message).slice(0, 300),
      },
    });
    return "failed" as const;
  }
}

/** Invitations : un petit lot à la fois (appelé en boucle par l'écran d'envoi). */
export async function sendInvitationBatch(eventId: string, max = 3) {
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    select: {
      status: true,
      plan: true,
      locale: true,
      timezone: true,
      rsvpDeadline: true,
      partnerOneName: true,
      partnerTwoName: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { startsAt: true },
      },
    },
  });
  if (event.status !== "ACTIVE" || !autoSendAvailable(event.plan))
    throw new Error("Envoi automatique indisponible pour ce mariage.");
  // Pas de numéro connecté : on n'essaie rien (sinon tout passerait en échec).
  if ((await connectionState()) !== "open") throw new Error(NOT_CONNECTED);
  const il = intlLocale(asGuestLocale(event.locale));
  const date = event.subEvents[0]
    ? formatDate(event.subEvents[0].startsAt, event.timezone, il)
    : undefined;
  const deadline = event.rsvpDeadline
    ? formatDate(event.rsvpDeadline, event.timezone, il)
    : undefined;
  const where = {
    eventId,
    invitedAt: null,
    phone: { not: null },
    messages: { none: { kind: "INVITATION" } },
  };
  const guests = await db.guest.findMany({
    where,
    orderBy: { name: "asc" },
    take: max,
    select: { id: true, name: true, phone: true, token: true },
  });
  let sent = 0;
  let failed = 0;
  for (const [i, g] of guests.entries()) {
    if (i) await spacing();
    const result = await deliver(
      eventId,
      g.id,
      "INVITATION",
      g.phone!,
      invitationMessage({
        guestName: g.name,
        one: event.partnerOneName,
        two: event.partnerTwoName,
        link: guestLink(g.token),
        date,
        deadline,
        locale: event.locale,
      }),
    );
    if (result === "sent") {
      sent++;
      await db.guest.updateMany({
        where: { id: g.id, eventId },
        data: { invitedAt: new Date() },
      });
    } else if (result === "failed") failed++;
  }
  const remaining = await db.guest.count({ where });
  return { sent, failed, remaining };
}

/** Jour calendaire dans le fuseau du mariage (« 2027-03-06 »). */
function localDay(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function daysBetween(fromDay: string, toDay: string) {
  return Math.round(
    (Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) /
      86_400_000,
  );
}

const REMINDER_KIND: Record<number, string> = {
  14: "RSVP_J14",
  7: "J7",
  1: "J1",
  0: "JOUR_J",
};

/**
 * Rappels du jour (tâche planifiée quotidienne) : J-14 aux invités sans réponse, J-7,
 * J-1 et le matin même aux invités qui ont confirmé. Au plus `budget` messages par passage.
 */
export async function runReminders(now = new Date(), budget = 30) {
  if (!whatsappServiceConfigured() || (await connectionState()) !== "open")
    return { sent: 0, failed: 0, events: 0, connected: false };
  const events = await db.event.findMany({
    where: { status: "ACTIVE", autoReminders: true, plan: "PREMIUM" },
    select: {
      id: true,
      locale: true,
      timezone: true,
      partnerOneName: true,
      partnerTwoName: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        select: {
          id: true,
          startsAt: true,
          venueName: true,
          address: true,
          mapsUrl: true,
        },
      },
    },
  });
  let sent = 0;
  let failed = 0;
  let touched = 0;
  for (const event of events) {
    const first = event.subEvents[0];
    if (!first) continue;
    const days = daysBetween(
      localDay(now, event.timezone),
      localDay(first.startsAt, event.timezone),
    );
    const kind = REMINDER_KIND[days];
    if (!kind) continue;
    touched++;
    const locale = asGuestLocale(event.locale);
    const r = guestDictionary(locale).reminders;
    const il = intlLocale(locale);
    const guests = await db.guest.findMany({
      where: {
        eventId: event.id,
        phone: { not: null },
        invitedAt: { not: null },
        rsvp: kind === "RSVP_J14" ? "PENDING" : "YES",
        messages: { none: { kind, status: { in: ["SENT", "SENDING"] } } },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        token: true,
        access: {
          select: {
            subEvent: {
              select: {
                id: true,
                startsAt: true,
                venueName: true,
                address: true,
                mapsUrl: true,
              },
            },
          },
        },
      },
    });
    for (const g of guests) {
      if (sent + failed >= budget)
        return { sent, failed, events: touched, connected: true };
      // La première cérémonie à laquelle CET invité est convié.
      const sub =
        g.access
          .map((a) => a.subEvent)
          .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0] ??
        first;
      const firstName = g.name.split(/\s+/)[0];
      const link = guestLink(g.token);
      const date = formatDate(first.startsAt, event.timezone, il);
      const time = formatTime(sub.startsAt, event.timezone, il);
      const maps =
        sub.mapsUrl ??
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${sub.venueName}, ${sub.address}`)}`;
      const text =
        kind === "RSVP_J14"
          ? r.rsvp(
              firstName,
              event.partnerOneName,
              event.partnerTwoName,
              date,
              link,
            )
          : kind === "J7"
            ? r.week(
                firstName,
                event.partnerOneName,
                event.partnerTwoName,
                date,
                link,
              )
            : kind === "J1"
              ? r.eve(firstName, time, sub.venueName, link)
              : r.day(firstName, time, sub.venueName, maps, link);
      if (sent + failed) await spacing();
      const result = await deliver(event.id, g.id, kind, g.phone!, text);
      if (result === "sent") sent++;
      else if (result === "failed") failed++;
    }
  }
  return { sent, failed, events: touched, connected: true };
}
