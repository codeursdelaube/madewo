import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { startAddonCheckout } from "@/app/(app)/evenements/actions";
import { PotSettingsForm } from "@/components/pot/PotSettingsForm";
import { SimpleActionForm } from "@/components/pot/SimpleActionForm";
import { FEATURES } from "@/config/features";
import { ADDONS, formatXof, POT_COMMISSION_RATE } from "@/config/plans";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { formatShortDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { isMockPayments } from "@/lib/payments";
import { commissionOf, potAllowed, potTotals } from "@/lib/pot";
import { requestPotPayout, savePot } from "./actions";

export const metadata: Metadata = { title: "Cagnotte" };

export default function CagnottePage({
  params,
}: PageProps<"/evenements/[id]/cagnotte">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <Cagnotte params={params} />
    </Suspense>
  );
}

async function Cagnotte({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { role } = await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      status: true,
      plan: true,
      potEnabled: true,
      timezone: true,
      pot: true,
    },
  });
  const pct = Math.round(POT_COMMISSION_RATE * 100);
  if (!FEATURES.pot) {
    return (
      <div className="rounded-box border border-dashed border-accent bg-base-100 p-8 text-center">
        <p className="font-display text-2xl">Cagnotte : bientôt disponible</p>
        <p className="mt-2 text-sm text-base-content/75">
          Vos proches pourront bientôt participer par mobile money depuis leur
          invitation.
        </p>
      </div>
    );
  }

  if (event.status !== "ACTIVE") {
    return (
      <p className="alert alert-warning alert-soft text-sm">
        <span>
          La cagnotte s&apos;active avec le forfait.{" "}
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

  if (!(await potAllowed(event))) {
    const addon = ADDONS.find((a) => a.key === "POT_ESSENTIEL")!;
    return (
      <div className="rounded-box border border-accent bg-base-100 p-5">
        <h2 className="font-display text-2xl font-semibold">
          Ajouter la cagnotte
        </h2>
        <p className="mt-1 text-sm text-base-content/75">
          Incluse dans les forfaits Standard et Premium. Avec l&apos;Essentiel,
          ajoutez-la pour {formatXof(addon.price)} (paiement unique), puis {pct}{" "}
          % de commission par contribution.
        </p>
        {role === "OWNER" ? (
          <div className="mt-4">
            <SimpleActionForm
              action={startAddonCheckout.bind(null, id, addon.key)}
              submitLabel={`Payer ${formatXof(addon.price)}`}
              note={
                isMockPayments()
                  ? "Mode simulation : aucun argent réel n'est débité."
                  : undefined
              }
            />
          </div>
        ) : (
          <p className="mt-3 text-sm">
            Seul l&apos;organisateur principal peut l&apos;ajouter.
          </p>
        )}
      </div>
    );
  }

  const pot = event.pot;
  const [totals, contributions, payouts] = pot
    ? await Promise.all([
        potTotals(id, pot.id),
        db.contribution.findMany({
          where: { potId: pot.id },
          orderBy: { createdAt: "desc" },
          take: 200,
        }),
        db.payment.findMany({
          where: { eventId: id, kind: "PAYOUT" },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
      ])
    : [null, [], []];

  return (
    <div className="grid gap-6">
      {totals ? (
        <section
          aria-label="Totaux"
          className="stats stats-vertical w-full border border-base-300 bg-base-100 sm:stats-horizontal"
        >
          <div className="stat">
            <div className="stat-title">Collecté</div>
            <div className="stat-value text-primary">
              {formatXof(totals.gross)}
            </div>
            <div className="stat-desc">
              {totals.count} contribution(s)
              {pot?.goalAmount
                ? ` · objectif ${formatXof(pot.goalAmount)}`
                : ""}
            </div>
          </div>
          <div className="stat">
            <div className="stat-title">Pour vous</div>
            <div className="stat-value text-success">
              {formatXof(totals.net)}
            </div>
            <div className="stat-desc">
              après commission ({formatXof(totals.commission)})
            </div>
          </div>
          <div className="stat">
            <div className="stat-title">Disponible</div>
            <div className="stat-value">{formatXof(totals.available)}</div>
            <div className="stat-desc">
              déjà versé : {formatXof(totals.paidOut)}
            </div>
          </div>
        </section>
      ) : null}

      {pot?.goalAmount && totals ? (
        <progress
          className="progress progress-secondary w-full"
          value={Math.min(totals.gross, pot.goalAmount)}
          max={pot.goalAmount}
          aria-label="Progression vers l'objectif"
        />
      ) : null}

      <PotSettingsForm
        action={savePot.bind(null, id)}
        commissionPct={pct}
        values={{
          enabled: event.potEnabled,
          title: pot?.title ?? "Notre cagnotte de mariage",
          goalAmount: pot?.goalAmount ?? null,
          minAmount: pot?.minAmount ?? 500,
          showNames: pot?.showNames ?? true,
          showAmounts: pot?.showAmounts ?? false,
          thankYouText: pot?.thankYouText ?? "",
        }}
      />

      {pot && role === "OWNER" ? (
        <section className="rounded-box border border-base-300 bg-base-100 p-5">
          <h2 className="font-display text-2xl font-semibold">
            Recevoir l&apos;argent
          </h2>
          <p className="mt-1 mb-3 text-sm text-base-content/75">
            Le disponible ({formatXof(totals?.available ?? 0)}) est versé sur
            votre compte mobile money.
          </p>
          <SimpleActionForm
            action={requestPotPayout.bind(null, id)}
            submitLabel="Demander le versement"
            phoneLabel="Numéro qui reçoit le versement"
          />
          {payouts.length ? (
            <ul className="mt-4 divide-y divide-base-300 text-sm">
              {payouts.map((p) => (
                <li key={p.id} className="flex justify-between py-2">
                  <span>{formatShortDate(p.createdAt, event.timezone)}</span>
                  <span>
                    {formatXof(p.amount)} ·{" "}
                    {p.status === "SUCCESS"
                      ? "versé"
                      : p.status === "PENDING"
                        ? "en cours"
                        : "échoué"}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {contributions.length ? (
        <section className="rounded-box border border-base-300 bg-base-100 p-5">
          <h2 className="font-display text-2xl font-semibold">Contributions</h2>
          <ul className="mt-3 divide-y divide-base-300">
            {contributions.map((c) => (
              <li
                key={c.id}
                className="flex items-start justify-between gap-3 py-2 text-sm"
              >
                <span>
                  <span className="block font-semibold">
                    {c.anonymous ? "Anonyme" : c.displayName || "Invité"}
                  </span>
                  {c.message ? (
                    <span className="block text-base-content/75">
                      « {c.message} »
                    </span>
                  ) : null}
                  <span className="text-xs text-base-content/60">
                    {formatShortDate(c.createdAt, event.timezone)}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-semibold">
                    {formatXof(c.amount)}
                  </span>
                  <span className="text-xs text-base-content/60">
                    net {formatXof(c.amount - commissionOf(c.amount))}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
