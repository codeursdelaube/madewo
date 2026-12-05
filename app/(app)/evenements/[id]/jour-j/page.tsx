import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AgentInviteForm } from "@/components/events/AgentInviteForm";
import { PLANS } from "@/config/plans";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/dates";
import { db } from "@/lib/db";
import { arrivals, expectedSeats } from "@/lib/scan/server";
import { createAgentLink, removeAgent, revokeAllQr } from "./actions";

export const metadata: Metadata = { title: "Jour J" };

export default function JourJPage({
  params,
}: PageProps<"/evenements/[id]/jour-j">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <JourJ params={params} />
    </Suspense>
  );
}

async function JourJ({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { role } = await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      plan: true,
      timezone: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        select: { id: true, name: true, startsAt: true, venueName: true },
      },
      members: {
        where: { role: "SCANNER" },
        select: {
          profileId: true,
          subEventIds: true,
          profile: { select: { fullName: true, phone: true, email: true } },
        },
      },
    },
  });
  if (event.status !== "ACTIVE") {
    return (
      <p className="alert alert-warning alert-soft text-sm">
        <span>
          Le scanner s&apos;active avec le forfait.{" "}
          <Link
            className="link font-semibold"
            href={`/evenements/${id}/paiement`}
          >
            Activer
          </Link>
        </span>
      </p>
    );
  }
  const stats = await Promise.all(
    event.subEvents.map(async (s) => ({
      id: s.id,
      arrived: await arrivals(s.id),
      expected: await expectedSeats(s.id),
    })),
  );
  const limit = PLANS.find((p) => p.key === event.plan)?.scanAgents;
  const names = Object.fromEntries(event.subEvents.map((s) => [s.id, s.name]));

  return (
    <div className="grid gap-6">
      <section aria-labelledby="ceremonies-scan" className="grid gap-3">
        <h2
          id="ceremonies-scan"
          className="font-display text-2xl font-semibold"
        >
          Scanner les entrées
        </h2>
        {event.subEvents.map((s) => {
          const st = stats.find((x) => x.id === s.id)!;
          return (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4"
            >
              <div>
                <p className="font-semibold">{s.name}</p>
                <p className="text-xs text-base-content/70">
                  {formatDate(s.startsAt, event.timezone)} ·{" "}
                  {formatTime(s.startsAt, event.timezone)}
                </p>
                <p className="mt-1 text-sm">
                  <strong>{st.arrived}</strong> arrivé(s) / {st.expected}{" "}
                  attendu(s)
                </p>
              </div>
              <Link
                href={`/scanner/${s.id}`}
                className="btn btn-secondary btn-sm rounded-full"
              >
                Ouvrir le scanner
              </Link>
            </div>
          );
        })}
      </section>

      <section
        aria-labelledby="agents"
        className="rounded-box border border-base-300 bg-base-100 p-5"
      >
        <h2 id="agents" className="font-display text-2xl font-semibold">
          Agents d&apos;accueil
        </h2>
        <p className="mt-1 text-sm text-base-content/75">
          {event.members.length} agent(s)
          {limit === null ? "" : ` sur ${limit} inclus dans votre forfait`}. Ils
          ne voient que les noms et le nombre de places, jamais les numéros.
        </p>
        <ul className="mt-3 divide-y divide-base-300">
          {event.members.map((m) => (
            <li
              key={m.profileId}
              className="flex items-center justify-between gap-2 py-2 text-sm"
            >
              <span>
                <span className="font-semibold">
                  {m.profile.fullName ||
                    m.profile.phone ||
                    m.profile.email ||
                    "Agent"}
                </span>
                <span className="block text-xs text-base-content/60">
                  {m.subEventIds
                    .map((s) => names[s])
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <form action={removeAgent.bind(null, id, m.profileId)}>
                <button
                  className="btn btn-ghost btn-xs text-error"
                  type="submit"
                >
                  Retirer
                </button>
              </form>
            </li>
          ))}
        </ul>
        {limit === null || event.members.length < (limit ?? 0) ? (
          <div className="mt-4">
            <AgentInviteForm
              action={createAgentLink.bind(null, id)}
              subEvents={event.subEvents}
            />
          </div>
        ) : (
          <p className="mt-3 text-sm text-base-content/75">
            Limite d&apos;agents atteinte pour votre forfait.
          </p>
        )}
      </section>

      {role === "OWNER" ? (
        <section className="rounded-box border border-error/40 bg-base-100 p-5">
          <h2 className="font-semibold">Révoquer tous les QR codes</h2>
          <p className="mt-1 text-sm text-base-content/75">
            En cas de fuite (capture partagée…). Les anciens QR deviennent
            invalides ; chaque invité retrouve un nouveau QR en rouvrant son
            lien. Les anciens liens d&apos;agent ne fonctionnent plus non plus ;
            les agents déjà inscrits refont « Préparer le jour J ».
          </p>
          <form action={revokeAllQr.bind(null, id)} className="mt-3">
            <button type="submit" className="btn btn-outline btn-error btn-sm">
              Révoquer et régénérer
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
