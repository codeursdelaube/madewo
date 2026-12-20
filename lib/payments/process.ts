import "server-only";

import { PLANS, type PlanKey } from "@/config/plans";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getProviderByName, type PaymentProvider } from "./index";
import type { CheckoutInput } from "./types";
import type { WebhookEvent } from "./types";

/** Délais de transaction : le défaut de Prisma (5 s) est trop court sur un réseau lent. */
const PAYMENT_TX = { maxWait: 10_000, timeout: 20_000 };

/** Garanti qu'un montant de paiement est un entier strictement positif (anti montant négatif / nul / NaN). */
export function assertPositiveAmount(amount: number, label = "Montant") {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error(`${label} invalide : doit être strictement positif.`);
  }
}

/** Valeur stockée pour « invités illimités ». */
export const UNLIMITED_GUESTS = 100_000;

export type PaymentMetadata =
  | { type: "PLAN"; plan: PlanKey }
  | { type: "ADDON"; addon: string }
  | { type: "PAYOUT"; phone: string; requestedBy: string }
  | {
      type: "CONTRIBUTION";
      potId: string;
      guestId?: string | null;
      displayName?: string | null;
      anonymous?: boolean;
      message?: string | null;
    };

export function planEntitlements(plan: PlanKey) {
  const cfg = PLANS.find((p) => p.key === plan)!;
  return {
    guestLimit: cfg.guestLimit ?? UNLIMITED_GUESTS,
    aiQuota: cfg.aiGenerations,
  };
}

/**
 * Applique un webhook vérifié. IDEMPOTENT : la transition PENDING → SUCCESS/FAILED est
 * conditionnelle (updateMany … where status = PENDING) ; un webhook rejoué ou concurrent ne
 * produit aucun effet supplémentaire.
 */
export async function applyWebhook(provider: string, event: WebhookEvent) {
  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerRef: event.providerRef },
    });
    if (!payment || payment.provider !== provider)
      return { ok: false as const, reason: "unknown_payment" };
    if (event.status === "PENDING")
      return { ok: true as const, changed: false };

    const { count } = await tx.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: {
        status: event.status,
        fee: event.fee ?? payment.fee,
        raw: event.raw as object,
      },
    });
    if (count === 0) return { ok: true as const, changed: false }; // déjà traité
    if (event.status !== "SUCCESS") return { ok: true as const, changed: true };
    if (!Number.isSafeInteger(payment.amount) || payment.amount <= 0)
      return { ok: false as const, reason: "invalid_amount" };

    const meta = payment.metadata as PaymentMetadata | null;
    if (meta?.type === "PLAN") {
      const ent = planEntitlements(meta.plan);
      const current = await tx.event.findUniqueOrThrow({
        where: { id: payment.eventId },
        select: { aiQuota: true, status: true, plan: true },
      });
      const previous = current.plan
        ? planEntitlements(current.plan)
        : { aiQuota: 0 };
      await tx.event.update({
        where: { id: payment.eventId },
        data: {
          plan: meta.plan,
          guestLimit: ent.guestLimit,
          // Montée en gamme : on ajoute la différence de quota IA au solde restant.
          aiQuota:
            current.aiQuota + Math.max(0, ent.aiQuota - previous.aiQuota),
          status: current.status === "DRAFT" ? "ACTIVE" : current.status,
          activatedAt: current.status === "DRAFT" ? new Date() : undefined,
          potEnabled: PLANS.find((p) => p.key === meta.plan)!.potIncluded
            ? undefined
            : false,
        },
      });
    } else if (meta?.type === "ADDON") {
      if (meta.addon === "AI_10")
        await tx.event.update({
          where: { id: payment.eventId },
          data: { aiQuota: { increment: 10 } },
        });
      if (meta.addon === "GUESTS_100")
        await tx.event.update({
          where: { id: payment.eventId },
          data: { guestLimit: { increment: 100 } },
        });
    } else if (meta?.type === "CONTRIBUTION") {
      await tx.contribution.create({
        data: {
          potId: meta.potId,
          guestId: meta.guestId ?? null,
          displayName: meta.anonymous ? null : (meta.displayName ?? null),
          anonymous: meta.anonymous ?? false,
          amount: payment.amount,
          message: meta.message ?? null,
          paymentId: payment.id,
        },
      });
    }
    return { ok: true as const, changed: true };
  }, PAYMENT_TX);
}

/**
 * Filet de sécurité quand le client revient avant le webhook : on demande l'état du paiement
 * à l'agrégateur (serveur à serveur, avec notre clé) et on l'applique s'il est tranché.
 * Le retour du client ne prouve rien : seule la réponse de l'agrégateur compte.
 */
export async function reconcilePayment(providerRef: string) {
  const payment = await db.payment.findUnique({
    where: { providerRef },
    select: { provider: true, status: true },
  });
  if (!payment || payment.status !== "PENDING") return;
  const provider = getProviderByName(payment.provider);
  if (!provider) return;
  const status = await provider
    .getStatus(providerRef)
    .catch(() => "PENDING" as const);
  if (status === "PENDING") return;
  await applyWebhook(provider.name, {
    providerRef,
    status,
    raw: { source: "status_check" },
  });
}

/** Une session de paiement non réglée est réutilisée pendant ce délai (anti double paiement). */
const REUSE_WINDOW_MS = 30 * 60_000;

/**
 * Crée (ou réutilise) une session de paiement et renvoie l'URL où envoyer le client.
 * Idempotence : sous verrou par clé (double clic, deux onglets), une session encore en attente
 * pour le même achat est réutilisée au lieu d'en ouvrir une seconde qui pourrait être payée
 * en double.
 */
export async function openCheckout(params: {
  provider: PaymentProvider;
  lockKey: string;
  /** Même achat : événement, type, montant, contenu (forfait, option, invité…). */
  sameAs: Prisma.PaymentWhereInput;
  payment: Omit<Prisma.PaymentUncheckedCreateInput, "provider" | "providerRef">;
  providerRef: string;
  checkout: Omit<CheckoutInput, "providerRef">;
}) {
  const { provider, providerRef } = params;
  assertPositiveAmount(params.payment.amount, "Montant du paiement");
  assertPositiveAmount(params.checkout.amount, "Montant de la session");
  if (params.payment.amount !== params.checkout.amount) {
    throw new Error("Incohérence de montant entre le paiement et la session.");
  }
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`select pg_advisory_xact_lock(hashtext(${params.lockKey}))::text as locked`;
      const existing = await tx.payment.findFirst({
        where: {
          ...params.sameAs,
          provider: provider.name,
          status: "PENDING",
          externalId: { not: null },
          createdAt: { gte: new Date(Date.now() - REUSE_WINDOW_MS) },
        },
        orderBy: { createdAt: "desc" },
        select: { raw: true },
      });
      const reuse = (existing?.raw as { checkoutUrl?: string } | null)
        ?.checkoutUrl;
      if (reuse) return reuse;

      await tx.payment.create({
        data: { ...params.payment, provider: provider.name, providerRef },
      });
      const { checkoutUrl, externalId } = await provider.createCheckout({
        ...params.checkout,
        providerRef,
      });
      await tx.payment.update({
        where: { providerRef },
        data: { externalId: externalId ?? null, raw: { checkoutUrl } },
      });
      return checkoutUrl;
    },
    { maxWait: 15_000, timeout: 40_000 },
  );
}
