import "server-only";

import { mockProvider } from "./mock";
import type { PaymentProvider } from "./types";

const PROVIDERS: Record<string, PaymentProvider> = {
  mock: mockProvider,
  // cinetpay: cinetpayProvider, fedapay: …, paydunya: … (à brancher)
};

export function providerName() {
  return (process.env.PAYMENT_PROVIDER ?? "mock").toLowerCase();
}

/** Fournisseur actif (PAYMENT_PROVIDER). */
export function getPaymentProvider(): PaymentProvider {
  const provider = PROVIDERS[providerName()];
  if (!provider)
    throw new Error(
      `Fournisseur de paiement inconnu ou non branché : ${providerName()}`,
    );
  return provider;
}

export function getProviderByName(name: string): PaymentProvider | null {
  return PROVIDERS[name.toLowerCase()] ?? null;
}

export function isMockPayments() {
  return providerName() === "mock";
}

export type { PaymentProvider } from "./types";
