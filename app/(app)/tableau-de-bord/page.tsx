import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { formatShortDate } from "@/lib/dates";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Mes événements" };

export default function TableauDeBordPage() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-primary">
          Mes événements
        </h1>
        <Link
          href="/evenements/nouveau"
          className="btn btn-secondary btn-sm rounded-full"
        >
          + Nouveau
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <EventList />
      </Suspense>
    </div>
  );
}

const ROLE_LABEL = {
  OWNER: "Organisateur",
  CO_ORGANIZER: "Co-organisateur",
  SCANNER: "Agent d'accueil",
} as const;
const STATUS_LABEL = {
  DRAFT: "Brouillon",
  ACTIVE: "Actif",
  FINISHED: "Terminé",
  ARCHIVED: "Archivé",
} as const;

async function EventList() {
  const user = await requireUser("/tableau-de-bord");
  const memberships = await db.eventMember.findMany({
    where: { profileId: user.id, event: { status: { not: "ARCHIVED" } } },
    orderBy: { createdAt: "desc" },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          status: true,
          city: true,
          timezone: true,
          subEvents: {
            orderBy: { startsAt: "asc" },
            take: 1,
            select: { startsAt: true },
          },
          _count: { select: { guests: true } },
        },
      },
    },
  });

  if (!memberships.length) {
    return (
      <div className="mt-8 rounded-box border border-dashed border-accent bg-base-100 p-8 text-center">
        <p className="font-display text-2xl">
          Aucun mariage pour l&apos;instant
        </p>
        <p className="mt-2 text-sm text-base-content/75">
          Créez votre premier événement : c&apos;est gratuit jusqu&apos;à
          l&apos;envoi des invitations.
        </p>
        <Link
          href="/evenements/nouveau"
          className="btn btn-secondary mt-6 rounded-full"
        >
          Créer mon mariage
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-6 grid gap-3 sm:grid-cols-2">
      {memberships.map(({ event, role }) => {
        const date = event.subEvents[0]?.startsAt;
        const href =
          role === "SCANNER" ? "/scanner" : `/evenements/${event.id}`;
        return (
          <li key={event.id}>
            <Link
              href={href}
              className="block rounded-box border border-base-300 bg-base-100 p-5 transition hover:border-secondary"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`badge badge-sm ${event.status === "ACTIVE" ? "badge-success" : "badge-ghost"}`}
                >
                  {STATUS_LABEL[event.status]}
                </span>
                <span className="text-xs text-base-content/60">
                  {ROLE_LABEL[role]}
                </span>
              </div>
              <p className="mt-2 font-display text-2xl font-semibold text-primary">
                {event.title}
              </p>
              <p className="text-sm text-base-content/75">
                {date
                  ? formatShortDate(date, event.timezone)
                  : "Date à définir"}
                {event.city ? ` · ${event.city}` : ""} · {event._count.guests}{" "}
                invité{event._count.guests > 1 ? "s" : ""}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2" aria-busy="true">
      <div className="skeleton h-32" />
      <div className="skeleton h-32" />
    </div>
  );
}
