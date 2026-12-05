import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/events/AutoRefresh";
import { formatXof } from "@/config/plans";
import { db } from "@/lib/db";
import { reconcilePayment } from "@/lib/payments/process";
import { loadGuestByToken } from "@/lib/guest-page";

/** Retour après contribution : n'enregistre rien, attend la confirmation du webhook. */
export default function MerciPage({
  params,
  searchParams,
}: PageProps<"/i/[token]/cagnotte/merci">) {
  return (
    <main className="grid min-h-svh place-items-center bg-base-200 p-4">
      <Suspense
        fallback={
          <span className="loading loading-dots loading-lg text-secondary" />
        }
      >
        <Status params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Status({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  const { ref } = await searchParams;
  const data = await loadGuestByToken(token);
  if (!data || typeof ref !== "string") notFound();
  let payment = await db.payment.findFirst({
    where: { providerRef: ref, eventId: data.event.id, kind: "CONTRIBUTION" },
  });
  if (!payment) notFound();
  if (payment.status === "PENDING") {
    await reconcilePayment(payment.providerRef);
    payment = (await db.payment.findUnique({ where: { id: payment.id } }))!;
  }
  const pot = await db.pot.findUnique({
    where: { eventId: data.event.id },
    select: { thankYouText: true },
  });
  const back = (
    <Link href={`/i/${token}`} className="btn btn-primary mt-6 rounded-full">
      Retour à mon invitation
    </Link>
  );
  if (payment.status === "SUCCESS") {
    return (
      <div
        className="max-w-sm rounded-box border-2 border-success bg-base-100 p-6 text-center"
        aria-live="polite"
      >
        <p className="font-display text-3xl font-semibold text-success">
          Merci !
        </p>
        <p className="mt-2">
          Votre contribution de {formatXof(payment.amount)} est bien arrivée.
        </p>
        <p className="mt-3 font-display text-lg italic">
          {pot?.thankYouText ||
            `${data.event.partnerOneName} & ${data.event.partnerTwoName} vous remercient du fond du cœur.`}
        </p>
        {back}
      </div>
    );
  }
  if (payment.status === "FAILED") {
    return (
      <div
        className="max-w-sm rounded-box border-2 border-error bg-base-100 p-6 text-center"
        aria-live="polite"
      >
        <p className="font-display text-3xl font-semibold text-error">
          Paiement non abouti
        </p>
        <p className="mt-2">Aucun montant n&apos;a été débité.</p>
        {back}
      </div>
    );
  }
  return (
    <div
      className="max-w-sm rounded-box bg-base-100 p-6 text-center"
      aria-live="polite"
    >
      <span className="loading loading-dots loading-lg text-secondary" />
      <p className="mt-3 font-display text-2xl font-semibold">
        Confirmation en cours…
      </p>
      <p className="mt-1 text-sm text-base-content/75">
        Validez l&apos;opération sur votre téléphone. Cette page se met à jour
        toute seule.
      </p>
      <AutoRefresh />
    </div>
  );
}
