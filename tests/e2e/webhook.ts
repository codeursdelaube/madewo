import { createHmac } from "node:crypto";

/** Même dérivation que lib/payments/mock.ts (copie volontaire : pas d'import server-only). */
export function signMockWebhookForTest(body: string) {
  const key = createHmac("sha256", process.env.QR_SECRET!)
    .update("madewo-mock-payment-webhook")
    .digest();
  return createHmac("sha256", key).update(body).digest("hex");
}
