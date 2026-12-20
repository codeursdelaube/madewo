import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import type {
  CheckoutInput,
  PaymentProvider,
  ProviderStatus,
  WebhookEvent,
} from "./types";

/**
 * Fournisseur SIMULÉ : reproduit le parcours réel (page de paiement externe → webhook signé)
 * sans argent réel. Activé par PAYMENT_PROVIDER=mock. À remplacer par un vrai agrégateur.
 */
function mockSecret() {
  // Clé dérivée du secret serveur : rien de plus à configurer pour la simulation.
  return createHmac("sha256", env.qrSecret())
    .update("madewo-mock-payment-webhook")
    .digest();
}

export function signMockWebhook(body: string) {
  return createHmac("sha256", mockSecret()).update(body).digest("hex");
}

export const mockProvider: PaymentProvider = {
  name: "MOCK",

  async createCheckout(input: CheckoutInput) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
      throw new Error("Montant de paiement invalide (doit être strictement positif).");
    }
    const url = new URL(
      `/paiement-simule/${encodeURIComponent(input.providerRef)}`,
      input.returnUrl,
    );
    return { checkoutUrl: url.toString() };
  },

  async verifyWebhook(request: Request): Promise<WebhookEvent[] | null> {
    const body = await request.text();
    const given = request.headers.get("x-mock-signature") ?? "";
    const expected = signMockWebhook(body);
    if (
      given.length !== expected.length ||
      !timingSafeEqual(Buffer.from(given), Buffer.from(expected))
    )
      return null;
    try {
      const data = JSON.parse(body) as {
        providerRef?: string;
        status?: ProviderStatus;
      };
      if (
        !data.providerRef ||
        !["SUCCESS", "FAILED", "PENDING"].includes(data.status ?? "")
      )
        return null;
      return [
        {
          providerRef: data.providerRef,
          status: data.status!,
          fee: 0,
          raw: data,
        },
      ];
    } catch {
      return null;
    }
  },

  async getStatus() {
    // La simulation ne connaît l'état qu'à travers son webhook.
    return "PENDING";
  },

  async requestPayout(input) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
      throw new Error("Montant de versement invalide (doit être strictement positif).");
    }
    return { payoutRef: `mock-payout-${input.reference}`, status: "SUCCESS" };
  },
};
