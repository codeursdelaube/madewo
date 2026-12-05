import "server-only";

import { PLANS, type PlanKey } from "@/config/plans";
import { db } from "@/lib/db";
import { getProviderByName } from "./index";
import type { WebhookEvent } from "./types";

/** Délais de transaction : le défaut de Prisma (5 s) est trop court sur un réseau lent. */
const PAYMENT_TX = { maxWait: 10_000, timeout: 20_000 };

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
