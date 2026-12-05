import "server-only";

import { PLANS, POT_COMMISSION_RATE } from "@/config/plans";
import { db } from "@/lib/db";

/** Commission Madéwo prélevée sur une contribution (affichée avant paiement). */
export function commissionOf(amount: number) {
  return Math.round(amount * POT_COMMISSION_RATE);
}

/** Cagnotte autorisée : incluse au forfait, ou option « Cagnotte » payée (forfait Essentiel). */
export async function potAllowed(event: { id: string; plan: string | null }) {
  if (PLANS.find((p) => p.key === event.plan)?.potIncluded) return true;
  const addon = await db.payment.findFirst({
    where: {
      eventId: event.id,
      kind: "ADDON",
      status: "SUCCESS",
      metadata: { path: ["addon"], equals: "POT_ESSENTIEL" },
    },
    select: { id: true },
  });
  return Boolean(addon);
}

/** Totaux de la cagnotte. Le disponible exclut les versements réussis ou en cours. */
export async function potTotals(eventId: string, potId: string) {
  const [contrib, payouts] = await Promise.all([
    db.contribution.aggregate({
      where: { potId },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    db.payment.aggregate({
      where: {
        eventId,
        kind: "PAYOUT",
        status: { in: ["PENDING", "SUCCESS"] },
      },
      _sum: { amount: true },
    }),
  ]);
  const gross = contrib._sum.amount ?? 0;
  const contributions = await db.contribution.findMany({
    where: { potId },
    select: { amount: true },
  });
  const commission = contributions.reduce(
    (n, c) => n + commissionOf(c.amount),
    0,
  );
  const net = gross - commission;
  const paidOut = payouts._sum.amount ?? 0;
  return {
    gross,
    commission,
    net,
    paidOut,
    available: Math.max(0, net - paidOut),
    count: contrib._count._all,
  };
}
