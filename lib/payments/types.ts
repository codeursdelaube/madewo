/**
 * Abstraction des agrégateurs mobile money (CinetPay, FedaPay, PayDunya…).
 * Règle d'or : on n'active JAMAIS rien au retour du client ; seul le webhook vérifié fait foi.
 */
export type ProviderStatus = "PENDING" | "SUCCESS" | "FAILED";

export type CheckoutInput = {
  /** Référence unique générée par Madéwo, stockée dans Payment.providerRef. */
  providerRef: string;
  amount: number;
  currency: "XOF";
  description: string;
  customerPhone?: string;
  customerName?: string;
  customerEmail?: string;
  /** Page où le client revient après le paiement (ne prouve rien). */
  returnUrl: string;
  /** URL du webhook (serveur à serveur). */
  notifyUrl: string;
};

export type WebhookEvent = {
  providerRef: string;
  status: ProviderStatus;
  /** Frais facturés par l'agrégateur, si communiqués. */
  fee?: number;
  raw: unknown;
};

export type PayoutInput = {
  amount: number;
  currency: "XOF";
  phone: string;
  reference: string;
};

export interface PaymentProvider {
  readonly name: string;
  /**
   * Répondre 200 (sans rien traiter) à une requête non signée : nécessaire quand l'agrégateur
   * teste l'URL avant d'enregistrer le webhook (SasPay).
   */
  readonly acceptsUnsignedProbe?: boolean;
  /** externalId : identifiant de la session chez l'agrégateur (Payment.externalId). */
  createCheckout(
    input: CheckoutInput,
  ): Promise<{ checkoutUrl: string; externalId?: string }>;
  /**
   * Vérifie la signature/authenticité et renvoie les paiements tranchés, ou null si la
   * requête n'est pas authentique (liste vide : rien à faire).
   */
  verifyWebhook(request: Request): Promise<WebhookEvent[] | null>;
  /** Interroge l'agrégateur (filet de sécurité si le webhook tarde). */
  getStatus(providerRef: string): Promise<ProviderStatus>;
  requestPayout(
    input: PayoutInput,
  ): Promise<{ payoutRef: string; status: ProviderStatus }>;
}
