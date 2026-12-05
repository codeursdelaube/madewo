import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { daysUntil, formatDate, formatTime } from "@/lib/dates";
import { db } from "@/lib/db";
import { SUB_EVENT_KINDS, type SubEventKind } from "@/lib/events";
import { redirect } from "next/navigation";

export default function EventOverviewPage({
  params,
}: PageProps<"/evenements/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <Overview params={params} />
    </Suspense>
  );
}

async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireEventRole(id, [
    "OWNER",
    "CO_ORGANIZER",
    "SCANNER",
  ]);
  if (!MANAGERS.includes(access.role)) redirect(`/scanner`);
  await connection();

  const [event, guestStats, seatsYes, arrivals] = await Promise.all([
    db.event.findUniqueOrThrow({
      where: { id },
      include: {
        subEvents: { orderBy: [{ startsAt: "asc" }, { position: "asc" }] },
      },
    }),
    db.guest.groupBy({
      by: ["rsvp"],
      where: { eventId: id },
      _count: { _all: true },
    }),
    db.guest.aggregate({
      where: { eventId: id, rsvp: "YES" },
      _sum: { rsvpSeats: true, seats: true },
    }),
    db.scan.aggregate({
      where: { subEvent: { eventId: id }, result: "ADMITTED" },
      _sum: { seatsIn: true },
    }),
  ]);

  const count = (s: "YES" | "NO" | "PENDING") =>
    guestStats.find((g) => g.rsvp === s)?._count._all ?? 0;
  const total = count("YES") + count("NO") + count("PENDING");
  const first = event.subEvents[0];
  const days = first ? daysUntil(first.startsAt, new Date()) : null;
  const isOwner = access.role === "OWNER";

  return (
    <div className="grid gap-6">
      {event.status === "DRAFT" ? (
        <div className="rounded-box border border-accent bg-base-100 p-5">
          <p className="font-display text-xl font-semibold">
            Votre mariage est en brouillon
          </p>
          <p className="mt-1 text-sm text-base-content/75">
            Préparez vos cérémonies, votre liste d&apos;invités et votre carte.
            Activez un forfait pour envoyer les invitations et générer les QR
            codes.
          </p>
          {isOwner ? (
            <Link
              href={`/evenements/${id}/paiement`}
              className="btn btn-secondary mt-4 rounded-full"
            >
              Activer mon forfait
            </Link>
          ) : null}
        </div>
      ) : null}

      <section
        aria-label="Chiffres clés"
        className="stats stats-vertical w-full border border-base-300 bg-base-100 sm:stats-horizontal"
      >
        <div className="stat">
          <div className="stat-title">Jour J</div>
          <div className="stat-value text-primary">
            {days === null
              ? "—"
              : days > 0
                ? `J-${days}`
                : days === 0
                  ? "Aujourd'hui"
                  : "Passé"}
          </div>
          <div className="stat-desc">
            {first ? formatDate(first.startsAt, event.timezone) : ""}
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Invités</div>
          <div className="stat-value">{total}</div>
          <div className="stat-desc">
            {event.guestLimit
              ? `sur ${event.guestLimit >= 100_000 ? "∞" : event.guestLimit} autorisés`
              : "forfait non activé"}
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Confirmés</div>
          <div className="stat-value text-success">
            {seatsYes._sum.rsvpSeats ?? seatsYes._sum.seats ?? 0}
          </div>
          <div className="stat-desc">
            {count("YES")} oui · {count("NO")} non · {count("PENDING")} en
            attente
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Arrivées</div>
          <div className="stat-value">{arrivals._sum.seatsIn ?? 0}</div>
          <div className="stat-desc">personnes scannées</div>
        </div>
      </section>

      <section
        aria-labelledby="ceremonies"
        className="rounded-box border border-base-300 bg-base-100 p-5"
      >
        <div className="flex items-center justify-between">
          <h2 id="ceremonies" className="font-display text-2xl font-semibold">
            Cérémonies
          </h2>
          {event.subEvents.length < 8 ? (
            <Link
              href={`/evenements/${id}/ceremonies/nouvelle`}
              className="btn btn-ghost btn-sm"
            >
              + Ajouter
            </Link>
          ) : null}
        </div>
        <ol className="mt-3 divide-y divide-base-300">
          {event.subEvents.map((s) => (
            <li
              key={s.id}
              className="flex items-start justify-between gap-3 py-3"
            >
              <div>
                <p className="font-semibold">{s.name}</p>
                <p className="text-sm text-base-content/75">
                  {formatDate(s.startsAt, event.timezone)} ·{" "}
                  {formatTime(s.startsAt, event.timezone)}
                </p>
                <p className="text-sm text-base-content/75">
                  {s.venueName} — {s.address}
                </p>
                <p className="text-xs text-base-content/60">
                  {SUB_EVENT_KINDS[s.kind as SubEventKind] ?? s.kind}
                </p>
              </div>
              <Link
                href={`/evenements/${id}/ceremonies/${s.id}`}
                className="btn btn-ghost btn-xs"
              >
                Modifier
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-label="Raccourcis"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {[
          { href: "invites", label: "Ajouter des invités" },
          { href: "carte", label: "Créer la carte" },
          { href: "jour-j", label: "Préparer le jour J" },
          { href: "paiement", label: "Forfait et paiement" },
        ].map((a) => (
          <Link
            key={a.href}
            href={`/evenements/${id}/${a.href}`}
            className="rounded-box border border-base-300 bg-base-100 p-4 text-sm font-semibold hover:border-secondary"
          >
            {a.label}
          </Link>
        ))}
      </section>
    </div>
  );
}
