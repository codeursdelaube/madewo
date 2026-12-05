import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/events/AutoRefresh";
import { formatXof } from "@/config/plans";
import { OWNER_ONLY, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { reconcilePayment } from "@/lib/payments/process";

/** Retour du client après paiement : n'active RIEN, attend le webhook. */
export default function RetourPage({
  params,
  searchParams,
}: PageProps<"/evenements/[id]/paiement/retour">) {
  return (
    <Suspense fallback={<div className="skeleton h-48 w-full" />}>
      <Status params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Status({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const { ref } = await searchParams;
  await requireEventRole(id, OWNER_ONLY);
  let payment =
    typeof ref === "string"
      ? await db.payment.findFirst({ where: { providerRef: ref, eventId: id } })
      : null;
  // Le webhook peut arriver après le client : on interroge l'agrégateur directement.
  if (payment?.status === "PENDING") {
    await reconcilePayment(payment.providerRef);
    payment = await db.payment.findUnique({ where: { id: payment.id } });
  }

  if (!payment) {
    return (
      <Box
        title="Paiement introuvable"
        text="Revenez à votre événement."
        href={`/evenements/${id}`}
        cta="Retour"
        tone="error"
      />
    );
  }
  if (payment.status === "SUCCESS") {
    return (
      <Box
        title="Paiement confirmé"
        text={`${formatXof(payment.amount)} reçus. Votre forfait est actif : vous pouvez envoyer vos invitations.`}
        href={`/evenements/${id}/invites`}
        cta="Ajouter mes invités"
        tone="success"
      />
    );
  }
  if (payment.status === "FAILED") {
    return (
      <Box
        title="Paiement non abouti"
        text="Aucun montant n'a été débité. Vous pouvez réessayer."
        href={`/evenements/${id}/paiement`}
        cta="Réessayer"
        tone="error"
      />
    );
  }
  return (
    <div
      className="rounded-box border border-base-300 bg-base-100 p-6 text-center"
      aria-live="polite"
    >
      <span className="loading loading-dots loading-lg text-secondary" />
      <p className="mt-3 font-display text-2xl font-semibold">
        En attente de confirmation…
      </p>
      <p className="mt-1 text-sm text-base-content/75">
        Validez l&apos;opération sur votre téléphone. Cette page se met à jour
        toute seule.
      </p>
      <AutoRefresh />
    </div>
  );
}

function Box({
  title,
  text,
  href,
  cta,
  tone,
}: {
  title: string;
  text: string;
  href: string;
  cta: string;
  tone: "success" | "error";
}) {
  return (
    <div
      className={`rounded-box border-2 bg-base-100 p-6 text-center ${tone === "success" ? "border-success" : "border-error"}`}
      aria-live="polite"
    >
      <p
        className={`font-display text-3xl font-semibold ${tone === "success" ? "text-success" : "text-error"}`}
      >
        {title}
      </p>
      <p className="mt-2 text-base-content/80">{text}</p>
      <Link href={href} className="btn btn-primary mt-5 rounded-full">
        {cta}
      </Link>
    </div>
  );
}
