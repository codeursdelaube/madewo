import type { Metadata } from "next";
import { Suspense } from "react";
import { startPlanCheckout } from "@/app/(app)/evenements/actions";
import { PlanCheckoutForm } from "@/components/events/PlanCheckoutForm";
import { OWNER_ONLY, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { isMockPayments } from "@/lib/payments";

export const metadata: Metadata = { title: "Forfait" };

export default function PaiementPage({
  params,
}: PageProps<"/evenements/[id]/paiement">) {
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="font-display text-2xl font-semibold">
        Choisir mon forfait
      </h2>
      <p className="mt-1 mb-5 text-sm text-base-content/75">
        Paiement unique par mobile money. Pas d&apos;abonnement.
      </p>
      <Suspense fallback={<div className="skeleton h-96 w-full" />}>
        <Checkout params={params} />
      </Suspense>
    </div>
  );
}

async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, OWNER_ONLY);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: { plan: true },
  });
  return (
    <PlanCheckoutForm
      action={startPlanCheckout.bind(null, id)}
      currentPlan={event.plan}
      simulated={isMockPayments()}
    />
  );
}
