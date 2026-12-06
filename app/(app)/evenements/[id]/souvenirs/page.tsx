import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UpgradeCard } from "@/components/events/UpgradeCard";
import { FEATURES } from "@/config/features";
import { formatXof } from "@/config/plans";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { guestDictionary } from "@/lib/i18n/guest";
import { FEATURE_MIN_PLAN, planAllows } from "@/lib/plan-features";
import { signedUrl } from "@/lib/storage";
import { waLink } from "@/lib/whatsapp";
import { deletePhoto, deleteWish, toggleWish } from "./actions";

export const metadata: Metadata = { title: "Souvenirs" };

export default function SouvenirsPage({
  params,
}: PageProps<"/evenements/[id]/souvenirs">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <Souvenirs params={params} />
    </Suspense>
  );
}

async function Souvenirs({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      plan: true,
      slug: true,
      locale: true,
      partnerOneName: true,
      partnerTwoName: true,
    },
  });
  if (!planAllows(event.plan, "souvenirs"))
    return (
      <UpgradeCard
        eventId={id}
        plan={FEATURE_MIN_PLAN.souvenirs}
        title="Mur de vœux, album et bilan"
        text="Vos invités laissent un mot projeté pendant la réception et déposent leurs photos dans un album privé. Après la fête : remerciements et bilan."
      />
    );

  const [guests, arrivedRows, wishes, photos, budget, pot] = await Promise.all([
    db.guest.findMany({
      where: { eventId: id },
      select: {
        id: true,
        name: true,
        phone: true,
        seats: true,
        rsvp: true,
        rsvpSeats: true,
      },
    }),
    db.scan.groupBy({
      by: ["guestId"],
      where: { subEvent: { eventId: id }, result: "ADMITTED" },
      _sum: { seatsIn: true },
    }),
    db.wish.findMany({
      where: { eventId: id },
      orderBy: { createdAt: "desc" },
      include: { guest: { select: { name: true } } },
    }),
    db.albumPhoto.findMany({
      where: { eventId: id },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: { guest: { select: { name: true } } },
    }),
    db.budgetItem.aggregate({
      where: { eventId: id },
      _sum: { planned: true, spent: true },
    }),
    FEATURES.pot
      ? db.contribution.aggregate({
          where: { pot: { eventId: id } },
          _sum: { amount: true },
          _count: { _all: true },
        })
      : null,
  ]);
  const photoUrls = await Promise.all(
    photos.map((p) => signedUrl("album", p.url, 3600)),
  );

  const arrivedIds = new Set(
    arrivedRows.map((r) => r.guestId).filter((x): x is string => Boolean(x)),
  );
  const arrivedPeople = arrivedRows.reduce(
    (n, r) => n + (r._sum.seatsIn ?? 0),
    0,
  );
  const yes = guests.filter((g) => g.rsvp === "YES");
  const no = guests.filter((g) => g.rsvp === "NO").length;
  const pending = guests.filter((g) => g.rsvp === "PENDING").length;
  // Remerciements : les invités venus (scan), sinon ceux qui avaient confirmé.
  const thankList = (
    arrivedIds.size ? guests.filter((g) => arrivedIds.has(g.id)) : yes
  ).filter((g) => g.phone);
  const g = guestDictionary(event.locale);

  return (
    <div className="grid gap-8">
      {/* Bilan */}
      <section aria-labelledby="bilan" className="grid gap-3">
        <h2 id="bilan" className="font-display text-2xl font-semibold">
          Bilan
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Invitations" value={String(guests.length)} />
          <Stat
            label="Réponses"
            value={`${yes.length} oui · ${no} non`}
            hint={pending ? `${pending} sans réponse` : undefined}
          />
          <Stat
            label="Personnes arrivées"
            value={String(arrivedPeople)}
            hint={`${arrivedIds.size} invitation(s) scannée(s)`}
          />
          <Stat
            label="Budget dépensé"
            value={formatXof(budget._sum.spent ?? 0)}
            hint={`prévu ${formatXof(budget._sum.planned ?? 0)}`}
          />
          {pot ? (
            <Stat
              label="Cagnotte"
              value={formatXof(pot._sum.amount ?? 0)}
              hint={`${pot._count._all} participation(s)`}
            />
          ) : null}
        </div>
      </section>

      {/* Mur de vœux */}
      <section aria-labelledby="voeux" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="voeux" className="font-display text-2xl font-semibold">
            Mur de vœux ({wishes.length})
          </h2>
          <Link
            href={`/e/${event.slug}/mur`}
            target="_blank"
            className="btn btn-secondary btn-sm rounded-full"
          >
            Projeter le mur
          </Link>
        </div>
        <p className="text-sm text-base-content/70">
          Ouvrez le mur sur l&apos;ordinateur relié au projecteur, connecté à
          votre compte : les nouveaux vœux apparaissent tout seuls.
        </p>
        {wishes.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {wishes.map((w) => (
              <li
                key={w.id}
                className={`rounded-box border bg-base-100 p-4 ${w.approved ? "border-base-300" : "border-dashed border-base-300 opacity-60"}`}
              >
                <p className="text-sm">« {w.text} »</p>
                <p className="mt-2 text-xs text-base-content/60">
                  {w.guest?.name ?? "Invité"}
                  {w.approved ? "" : " · masqué"}
                </p>
                <div className="mt-2 flex gap-2">
                  <form action={toggleWish.bind(null, id, w.id)}>
                    <button type="submit" className="btn btn-ghost btn-xs">
                      {w.approved ? "Masquer" : "Réafficher"}
                    </button>
                  </form>
                  <form action={deleteWish.bind(null, id, w.id)}>
                    <button
                      type="submit"
                      className="btn btn-ghost btn-xs text-error"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-base-content/60">
            Aucun vœu pour l&apos;instant : vos invités peuvent en laisser
            depuis leur page.
          </p>
        )}
      </section>

      {/* Album */}
      <section aria-labelledby="album" className="grid gap-3">
        <h2 id="album" className="font-display text-2xl font-semibold">
          Album ({photos.length})
        </h2>
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p, i) =>
              photoUrls[i] ? (
                <li key={p.id} className="grid gap-1">
                  <a
                    href={photoUrls[i]!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- URL signée courte */}
                    <img
                      src={photoUrls[i]!}
                      alt={`Photo de ${p.guest?.name ?? "un invité"}`}
                      loading="lazy"
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  </a>
                  <div className="flex items-center justify-between gap-1 text-xs text-base-content/60">
                    <span className="truncate">
                      {p.guest?.name ?? "Invité"}
                    </span>
                    <form action={deletePhoto.bind(null, id, p.id)}>
                      <button
                        type="submit"
                        className="btn btn-ghost btn-xs text-error"
                        aria-label="Supprimer la photo"
                      >
                        ✕
                      </button>
                    </form>
                  </div>
                </li>
              ) : null,
            )}
          </ul>
        ) : (
          <p className="text-sm text-base-content/60">
            Les photos déposées par vos invités apparaîtront ici.
          </p>
        )}
      </section>

      {/* Remerciements */}
      <section aria-labelledby="merci" className="grid gap-3">
        <h2 id="merci" className="font-display text-2xl font-semibold">
          Remerciements
        </h2>
        <p className="text-sm text-base-content/70">
          {arrivedIds.size
            ? "Les invités venus au mariage (d'après le scan à l'entrée)."
            : "Les invités qui ont confirmé leur présence."}{" "}
          Un message de remerciement est préparé pour chacun sur WhatsApp.
        </p>
        {thankList.length ? (
          <ul className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
            {thankList.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="font-semibold">{t.name}</span>
                <a
                  href={waLink(
                    t.phone,
                    g.thanks(
                      t.name.split(/\s+/)[0],
                      event.partnerOneName,
                      event.partnerTwoName,
                    ),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-success btn-xs rounded-full"
                >
                  Remercier
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-base-content/60">
            Aucun invité avec un numéro WhatsApp pour l&apos;instant.
          </p>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-4">
      <p className="text-xs text-base-content/70">{label}</p>
      <p className="font-display mt-1 text-xl font-semibold text-primary">
        {value}
      </p>
      {hint ? <p className="text-xs text-base-content/60">{hint}</p> : null}
    </div>
  );
}
