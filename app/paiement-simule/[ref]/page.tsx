import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { formatXof } from "@/config/plans";
import { db } from "@/lib/db";
import { isMockPayments } from "@/lib/payments";
import { signMockWebhook } from "@/lib/payments/mock";
import type { PaymentMetadata } from "@/lib/payments/process";

export const metadata: Metadata = {
  title: "Paiement simulé",
  robots: { index: false },
};

/**
 * Imite la page hébergée d'un agrégateur mobile money. N'existe qu'en mode PAYMENT_PROVIDER=mock.
 * Le bouton envoie un VRAI webhook signé à /api/payments/webhook/mock : le parcours testé est
 * identique à celui de production.
 */
export default function MockCheckoutPage({
  params,
}: PageProps<"/paiement-simule/[ref]">) {
  return (
    <main className="grid min-h-svh place-items-center bg-[#1f2937] p-4 text-white">
      <Suspense
        fallback={<span className="loading loading-spinner loading-lg" />}
      >
        <Checkout params={params} />
      </Suspense>
    </main>
  );
}

async function Checkout({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if (!isMockPayments()) notFound();
  const providerRef = decodeURIComponent(ref);
  const payment = await db.payment.findUnique({
    where: { providerRef },
    include: { event: { select: { title: true } } },
  });
  if (!payment || payment.provider !== "MOCK") notFound();

  return (
    <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-gray-900 shadow-2xl">
      <p className="text-xs font-bold tracking-widest text-amber-600 uppercase">
        Simulation · aucun argent réel
      </p>
      <p className="mt-3 text-sm text-gray-500">Paiement à</p>
      <p className="text-lg font-semibold">Madéwo — {payment.event.title}</p>
      <p className="mt-4 text-4xl font-bold">{formatXof(payment.amount)}</p>
      <p className="mt-1 text-xs text-gray-500">
        Réf. {payment.providerRef.slice(0, 16)}…
      </p>
      {payment.status !== "PENDING" ? (
        <p className="mt-6 rounded-lg bg-gray-100 p-3 text-sm">
          Ce paiement est déjà traité ({payment.status}).
        </p>
      ) : (
        <div className="mt-6 grid gap-2">
          <form action={settle.bind(null, providerRef, "SUCCESS")}>
            <button
              className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white"
              type="submit"
            >
              Valider le paiement
            </button>
          </form>
          <form action={settle.bind(null, providerRef, "FAILED")}>
            <button
              className="w-full rounded-xl bg-gray-200 py-3 font-semibold"
              type="submit"
            >
              Refuser / annuler
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

async function settle(providerRef: string, status: "SUCCESS" | "FAILED") {
  "use server";
  if (!isMockPayments()) notFound();
  const payment = await db.payment.findUnique({ where: { providerRef } });
  if (!payment) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const body = JSON.stringify({ providerRef, status });
  await fetch(`${proto}://${host}/api/payments/webhook/mock`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-mock-signature": signMockWebhook(body),
    },
    body,
    cache: "no-store",
  });

  const meta = payment.metadata as
    (PaymentMetadata & { returnPath?: string }) | null;
  const back =
    meta?.type === "CONTRIBUTION" && meta.returnPath?.startsWith("/")
      ? meta.returnPath
      : `/evenements/${payment.eventId}/paiement/retour?ref=${encodeURIComponent(providerRef)}`;
  redirect(back);
}
