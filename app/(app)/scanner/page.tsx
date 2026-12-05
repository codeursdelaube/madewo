import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/dates";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Scanner" };

export default function ScannerHome() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-display text-3xl font-semibold text-primary">
        Accueil des invités
      </h1>
      <p className="mt-1 mb-5 text-sm text-base-content/75">
        Choisissez la cérémonie dont vous gérez l&apos;entrée.
      </p>
      <Suspense fallback={<div className="skeleton h-40 w-full" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const user = await requireUser("/scanner");
  const members = await db.eventMember.findMany({
    where: { profileId: user.id, event: { status: "ACTIVE" } },
    include: {
      event: {
        select: {
          title: true,
          timezone: true,
          subEvents: {
            orderBy: { startsAt: "asc" },
            select: { id: true, name: true, startsAt: true, venueName: true },
          },
        },
      },
    },
  });
  const items = members.flatMap((m) =>
    m.event.subEvents
      .filter((s) => m.role !== "SCANNER" || m.subEventIds.includes(s.id))
      .map((s) => ({ ...s, title: m.event.title, tz: m.event.timezone })),
  );
  if (!items.length)
    return (
      <p className="rounded-box border border-dashed border-base-300 bg-base-100 p-6 text-center text-sm">
        Aucune cérémonie à scanner. Demandez un lien d&apos;agent aux mariés.
      </p>
    );
  return (
    <ul className="grid gap-3">
      {items.map((s) => (
        <li key={s.id}>
          <Link
            href={`/scanner/${s.id}`}
            className="block rounded-box border border-base-300 bg-base-100 p-4 hover:border-secondary"
          >
            <p className="text-xs text-base-content/60">{s.title}</p>
            <p className="font-display text-xl font-semibold">{s.name}</p>
            <p className="text-sm text-base-content/75">
              {formatDate(s.startsAt, s.tz)} · {formatTime(s.startsAt, s.tz)} ·{" "}
              {s.venueName}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
