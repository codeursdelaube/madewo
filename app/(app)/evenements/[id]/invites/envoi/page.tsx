import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BurstSender } from "@/components/guests/BurstSender";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { guestLink } from "@/lib/links";
import { asGuestLocale, intlLocale } from "@/lib/i18n/guest";
import { invitationMessage, waLink } from "@/lib/whatsapp";
import { markInvited } from "../actions";

export default function BurstPage({
  params,
}: PageProps<"/evenements/[id]/invites/envoi">) {
  return (
    <div className="mx-auto max-w-md">
      <h2 className="mb-4 font-display text-2xl font-semibold">
        Envoi en rafale
      </h2>
      <Suspense fallback={<div className="skeleton h-80 w-full" />}>
        <Burst params={params} />
      </Suspense>
    </div>
  );
}

async function Burst({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      partnerOneName: true,
      partnerTwoName: true,
      timezone: true,
      rsvpDeadline: true,
      locale: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { startsAt: true },
      },
      guests: {
        where: { invitedAt: null, phone: { not: null } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, phone: true, token: true },
      },
    },
  });
  if (event.status !== "ACTIVE") redirect(`/evenements/${id}/paiement`);
  const date = event.subEvents[0]
    ? formatDate(
        event.subEvents[0].startsAt,
        event.timezone,
        intlLocale(asGuestLocale(event.locale)),
      )
    : undefined;
  const deadline = event.rsvpDeadline
    ? formatDate(
        event.rsvpDeadline,
        event.timezone,
        intlLocale(asGuestLocale(event.locale)),
      )
    : undefined;
  const items = event.guests.map((g) => ({
    id: g.id,
    name: g.name,
    phone: g.phone!,
    waHref: waLink(
      g.phone,
      invitationMessage({
        guestName: g.name,
        one: event.partnerOneName,
        two: event.partnerTwoName,
        link: guestLink(g.token),
        date,
        deadline,
        locale: event.locale,
      }),
    ),
  }));
  return (
    <BurstSender
      items={items}
      backHref={`/evenements/${id}/invites`}
      markInvited={markInvited.bind(null, id)}
    />
  );
}
