import "server-only";

import { planEntitlements } from "@/lib/payments/process";

/**
 * Comptes Premium offerts (équipe Madéwo, partenaires) : variable serveur PREMIUM_EMAILS,
 * adresses séparées par des virgules. Leurs nouveaux mariages sont actifs en Premium
 * dès la création, sans paiement.
 */
export function isCompPremium(email: string | null | undefined) {
  if (!email) return false;
  const list = (process.env.PREMIUM_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/** Champs d'un mariage Premium offert, à la création. */
export function compPremiumFields() {
  const ent = planEntitlements("PREMIUM");
  return {
    status: "ACTIVE" as const,
    plan: "PREMIUM" as const,
    guestLimit: ent.guestLimit,
    aiQuota: ent.aiQuota,
    activatedAt: new Date(),
  };
}
