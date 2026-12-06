import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GuestList } from "@/components/guests/GuestList";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { guestCapacity } from "@/lib/guests";
import { guestLink } from "@/lib/links";
import { InvitationLanguage } from "@/components/guests/InvitationLanguage";
import { asGuestLocale, intlLocale } from "@/lib/i18n/guest";
import { setInvitationLocale } from "./actions";
import { invitationMessage, waLink } from "@/lib/whatsapp";
import { markInvited } from "./actions";

export const metadata: Metadata = { title: "Invités" };

export default function InvitesPage({
  params,
}: PageProps<"/evenements/[id]/invites">) {
  return (
    <Suspense fallback={<GuestsSkeleton />}>
      <Guests params={params} />
    </Suspense>
  );
}

async function Guests({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      guestLimit: true,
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
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          phone: true,
          category: true,
          seats: true,
          rsvp: true,
          rsvpSeats: true,
          invitedAt: true,
          token: true,
        },
      },
    },
  });
  const canSend = event.status === "ACTIVE";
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
  const capacity = guestCapacity(event);
  const seats = event.guests.reduce((n, g) => n + g.seats, 0);
  const pending = event.guests.filter((g) => !g.invitedAt && g.phone).length;

  const rows = event.guests.map((g) => {
    const link = guestLink(g.token);
    return {
      id: g.id,
      name: g.name,
      phone: g.phone,
      category: g.category,
      seats: g.seats,
      rsvp: g.rsvp,
      rsvpSeats: g.rsvpSeats,
      invited: Boolean(g.invitedAt),
      link,
      waHref: g.phone
        ? waLink(
            g.phone,
            invitationMessage({
              guestName: g.name,
              one: event.partnerOneName,
              two: event.partnerTwoName,
              link,
              date,
              deadline,
              locale: event.locale,
            }),
          )
        : null,
    };
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-base-content/75">
          <strong className="text-base-content">{event.guests.length}</strong>{" "}
          invitation{event.guests.length > 1 ? "s" : ""} · {seats} place
          {seats > 1 ? "s" : ""}
          {capacity < 100_000 ? ` · limite ${capacity}` : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/evenements/${id}/invites/ajouter`}
            className="btn btn-primary btn-sm rounded-full"
          >
            + Ajouter
          </Link>
          <Link
            href={`/evenements/${id}/invites/importer`}
            className="btn btn-outline btn-sm rounded-full"
          >
            Importer
          </Link>
          {canSend && pending > 0 ? (
            <Link
              href={`/evenements/${id}/invites/envoi`}
              className="btn btn-success btn-sm rounded-full"
            >
              Envoyer ({pending})
            </Link>
          ) : null}
        </div>
      </div>

      <InvitationLanguage
        action={setInvitationLocale.bind(null, id)}
        value={asGuestLocale(event.locale)}
      />

      {!canSend ? (
        <p className="alert alert-warning alert-soft text-sm">
          <span>
            Brouillon : préparez votre liste dès maintenant. Les liens
            personnels et l&apos;envoi WhatsApp s&apos;activent avec le forfait.{" "}
            <Link
              href={`/evenements/${id}/paiement`}
              className="link font-semibold"
            >
              Activer
            </Link>
          </span>
        </p>
      ) : null}

      {rows.length ? (
        <GuestList
          eventId={id}
          guests={rows}
          canSend={canSend}
          markInvited={markInvited.bind(null, id)}
        />
      ) : (
        <div className="rounded-box border border-dashed border-accent bg-base-100 p-8 text-center">
          <p className="font-display text-2xl">Votre liste est vide</p>
          <p className="mt-2 text-sm text-base-content/75">
            Ajoutez vos invités un par un, depuis vos contacts ou en collant une
            liste Excel.
          </p>
        </div>
      )}
    </div>
  );
}

function GuestsSkeleton() {
  return (
    <div className="grid gap-3" aria-busy="true">
      <div className="skeleton h-8 w-full" />
      <div className="skeleton h-10 w-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="skeleton h-14 w-full" />
      ))}
    </div>
  );
}
