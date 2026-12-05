import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuestForm } from "@/components/guests/GuestForm";
import { isUuid, MANAGERS, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { CATEGORIES } from "@/lib/guests";
import { guestLink } from "@/lib/links";
import { deleteGuest, resetGuestLink, saveGuest } from "../actions";

export default function GuestPage({
  params,
}: PageProps<"/evenements/[id]/invites/[guestId]">) {
  return (
    <div className="mx-auto max-w-xl">
      <Suspense fallback={<div className="skeleton h-[32rem] w-full" />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

const RSVP_LABEL = {
  YES: "A confirmé",
  NO: "Ne viendra pas",
  PENDING: "Pas encore répondu",
} as const;

async function Detail({
  params,
}: {
  params: Promise<{ id: string; guestId: string }>;
}) {
  const { id, guestId } = await params;
  await requireEventRole(id, MANAGERS);
  if (!isUuid(guestId)) notFound();
  const [guest, subEvents, event] = await Promise.all([
    db.guest.findFirst({
      where: { id: guestId, eventId: id },
      include: { access: { select: { subEventId: true } } },
    }),
    db.subEvent.findMany({
      where: { eventId: id },
      orderBy: { startsAt: "asc" },
      select: { id: true, name: true },
    }),
    db.event.findUniqueOrThrow({ where: { id }, select: { status: true } }),
  ]);
  if (!guest) notFound();
  const local = guest.phone?.startsWith("+228")
    ? guest.phone.slice(4)
    : (guest.phone ?? "");

  return (
    <>
      <h2 className="font-display text-2xl font-semibold">{guest.name}</h2>
      <p className="mt-1 mb-4 text-sm text-base-content/75">
        {RSVP_LABEL[guest.rsvp]}
        {guest.rsvp === "YES" && guest.rsvpSeats
          ? ` · ${guest.rsvpSeats} personne(s)`
          : ""}
        {guest.rsvpMessage ? ` · « ${guest.rsvpMessage} »` : ""}
      </p>
      {event.status === "ACTIVE" ? (
        <div className="mb-4 rounded-box border border-base-300 bg-base-100 p-4 text-sm">
          <p className="font-semibold">Lien personnel</p>
          <p className="mt-1 break-all text-base-content/75">
            {guestLink(guest.token)}
          </p>
          <div className="mt-2 flex gap-2">
            <Link
              href={`/i/${guest.token}`}
              target="_blank"
              className="btn btn-ghost btn-xs"
            >
              Voir comme l&apos;invité
            </Link>
            <form action={resetGuestLink.bind(null, id, guestId)}>
              <button className="btn btn-ghost btn-xs" type="submit">
                Générer un nouveau lien
              </button>
            </form>
          </div>
        </div>
      ) : null}
      <GuestForm
        action={saveGuest.bind(null, id, guestId)}
        subEvents={subEvents}
        categories={CATEGORIES}
        backHref={`/evenements/${id}/invites`}
        submitLabel="Enregistrer"
        values={{
          name: guest.name,
          phone: local,
          category: guest.category ?? "",
          seats: guest.seats,
          notes: guest.notes ?? "",
          subEventIds: guest.access.map((a) => a.subEventId),
        }}
      />
      <form action={deleteGuest.bind(null, id, guestId)} className="mt-4">
        <button type="submit" className="btn btn-ghost btn-sm text-error">
          Supprimer cet invité
        </button>
      </form>
    </>
  );
}
