import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import type {
  CheckoutInput,
  PaymentProvider,
  ProviderStatus,
  WebhookEvent,
} from "./types";

/**
 * SasPay (https://docs.saspay.me) : page de paiement hébergée (checkout session) et webhooks
 * signés HMAC-SHA256. Activé par PAYMENT_PROVIDER=saspay.
 *
 * Sécurité : un webhook ne sert que de DÉCLENCHEUR. Le statut qui fait foi est toujours relu
 * auprès de l'API SasPay (GET /checkout-sessions/{id}/status/) avec notre clé secrète.
 */

const NAME = "SASPAY";
/** Une session SasPay non payée ne nous intéresse plus au-delà de ce délai. */
const RECONCILE_WINDOW_MS = 7 * 86_400_000;
const WEBHOOK_TOLERANCE_S = 300;

function apiBase() {
  return (process.env.SASPAY_API_URL ?? "https://api.saspay.me/api/v1").replace(
    /\/$/,
    "",
  );
}

function secretKey() {
  const key = process.env.SASPAY_SECRET_KEY;
  if (!key)
    throw new Error("Variable d'environnement manquante : SASPAY_SECRET_KEY");
  return key;
}

type Envelope<T> = {
  success: boolean;
  data?: T;
  error?: unknown;
};

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !body?.success || !body.data) {
    // Jamais la clé ni la réponse brute complète dans les journaux.
    throw new Error(
      `SasPay ${res.status} sur ${path} : ${JSON.stringify(body?.error ?? null).slice(0, 300)}`,
    );
  }
  return body.data;
}

/** Indicatif international → code pays ISO2 attendu par SasPay. */
const COUNTRY_BY_PREFIX: Record<string, string> = {
  "228": "TG",
  "229": "BJ",
  "225": "CI",
  "221": "SN",
  "226": "BF",
  "223": "ML",
  "227": "NE",
  "224": "GN",
  "237": "CM",
  "233": "GH",
  "234": "NG",
  "243": "CD",
};

function countryOf(phone?: string) {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return COUNTRY_BY_PREFIX[digits.slice(0, 3)];
}

type CheckoutSession = { id: string; checkout_url: string; status: string };
type SessionStatus = {
  id: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";
  transaction_id: string | null;
  transaction_status: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | null;
  transaction_reference: string | null;
};

function toStatus(s: SessionStatus): ProviderStatus {
  if (s.status === "PAID" || s.transaction_status === "SUCCESS")
    return "SUCCESS";
  if (s.status === "EXPIRED" || s.status === "CANCELLED") return "FAILED";
  if (s.transaction_status === "FAILED" || s.transaction_status === "CANCELLED")
    return "FAILED";
  return "PENDING";
}

async function sessionStatus(externalId: string) {
  return call<SessionStatus>(
    `/checkout-sessions/${encodeURIComponent(externalId)}/status/`,
  );
}

type SessionDetail = {
  id: string;
  amount: string;
  currency: string;
  status: string;
};

/**
 * Statut qui fait foi, relu chez SasPay. Un paiement n'est « réussi » que si la session payée
 * porte EXACTEMENT le montant et la devise que nous avions demandés ; sinon il reste en attente
 * (examen manuel), jamais activé.
 */
async function settledStatus(
  externalId: string,
  expected: { amount: number; currency: string },
): Promise<{ status: ProviderStatus; session: SessionStatus }> {
  const session = await sessionStatus(externalId);
  const status = toStatus(session);
  if (status !== "SUCCESS") return { status, session };
  const detail = await call<SessionDetail>(
    `/checkout-sessions/${encodeURIComponent(externalId)}/`,
  );
  const paid = Math.round(Number.parseFloat(detail.amount) * 100);
  if (
    !Number.isSafeInteger(paid) ||
    paid <= 0 ||
    paid !== expected.amount * 100 ||
    detail.currency.toUpperCase() !== expected.currency.toUpperCase()
  ) {
    console.error(
      `[SasPay] session ${externalId} payée mais montant/devise inattendus : laissée en attente`,
    );
    return { status: "PENDING", session };
  }
  return { status, session };
}

function verifySignature(
  rawBody: string,
  signature: string,
  timestamp: string,
) {
  const secret = process.env.SASPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !/^\d+$/.test(timestamp)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > WEBHOOK_TOLERANCE_S) return false;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const saspayProvider: PaymentProvider = {
  name: NAME,
  acceptsUnsignedProbe: true,

  async createCheckout(input: CheckoutInput) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
      throw new Error("Montant de paiement invalide (doit être strictement positif).");
    }
    const session = await call<CheckoutSession>("/checkout-sessions/", {
      method: "POST",
      body: JSON.stringify({
        amount: input.amount.toFixed(2),
        currency: input.currency,
        description: input.description.slice(0, 250),
        // E-mail exigé par SasPay : celui du client s'il est connu, sinon une adresse technique.
        customer_email:
          input.customerEmail ||
          `paiement-${input.providerRef.slice(-12).toLowerCase()}@madewo.app`,
        customer_name: (input.customerName || "Client Madéwo").slice(0, 120),
        customer_phone: input.customerPhone,
        country: countryOf(input.customerPhone),
        return_url: input.returnUrl,
        metadata: { madewo_ref: input.providerRef },
      }),
    });
    return { checkoutUrl: session.checkout_url, externalId: session.id };
  },

  /**
   * Webhook SasPay vérifié → on relit auprès de l'API l'état de nos paiements SasPay encore en
   * attente (fenêtre de 7 jours) et on renvoie ceux qui sont tranchés. Indépendant de la forme
   * exacte du payload, et sans jamais croire un statut envoyé dans la requête.
   */
  async verifyWebhook(request: Request) {
    const raw = await request.text();
    const ok = verifySignature(
      raw,
      request.headers.get("x-webhook-signature") ?? "",
      request.headers.get("x-webhook-timestamp") ?? "",
    );
    if (!ok) return null;
    let eventName = "";
    try {
      eventName = String((JSON.parse(raw) as { event?: string }).event ?? "");
    } catch {
      return null;
    }
    if (!eventName.startsWith("transaction.")) return [];

    const pending = await db.payment.findMany({
      where: {
        provider: NAME,
        status: "PENDING",
        externalId: { not: null },
        createdAt: { gte: new Date(Date.now() - RECONCILE_WINDOW_MS) },
      },
      select: {
        providerRef: true,
        externalId: true,
        amount: true,
        currency: true,
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    const events: WebhookEvent[] = [];
    for (const p of pending) {
      try {
        const { status, session } = await settledStatus(p.externalId!, p);
        if (status !== "PENDING")
          events.push({
            providerRef: p.providerRef,
            status,
            raw: { event: eventName, session },
          });
      } catch {
        // Une session illisible n'empêche pas de traiter les autres.
      }
    }
    return events;
  },

  async getStatus(providerRef: string) {
    const payment = await db.payment.findUnique({
      where: { providerRef },
      select: { externalId: true, amount: true, currency: true },
    });
    if (!payment?.externalId) return "PENDING";
    return (await settledStatus(payment.externalId, payment)).status;
  },

  async requestPayout() {
    // Le décaissement SasPay exige le code réseau de l'opérateur (moov_tg, togocel…) et une
    // IP de serveur autorisée : à brancher avec la cagnotte (désactivée pour l'instant).
    throw new Error("Décaissement SasPay pas encore disponible.");
  },
};
