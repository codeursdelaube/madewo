import "server-only";

import { setTimeout as sleep } from "node:timers/promises";

/**
 * Envoi WhatsApp automatique via le service Baileys de Madéwo (services/whatsapp),
 * hébergé sur un serveur toujours allumé. Variables serveur : WHATSAPP_SERVICE_URL,
 * WHATSAPP_SERVICE_TOKEN. Sans elles, l'envoi automatique est désactivé (le manuel reste).
 */

export function whatsappServiceConfigured() {
  return Boolean(
    process.env.WHATSAPP_SERVICE_URL && process.env.WHATSAPP_SERVICE_TOKEN,
  );
}

async function call(path: string, init: RequestInit = {}) {
  const base = process.env.WHATSAPP_SERVICE_URL!.replace(/\/$/, "");
  return fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_SERVICE_TOKEN!}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    // Le service met les envois en file (4 à 6 s chacun) : on attend assez longtemps
    // pour ne pas abandonner un message qui partira quand même (risque de doublon).
    signal: AbortSignal.timeout(90_000),
  });
}

/** État du numéro : open (connecté), connecting, close ; null si injoignable. */
export async function connectionState(): Promise<string | null> {
  if (!whatsappServiceConfigured()) return null;
  try {
    const res = await call("/status");
    if (!res.ok) return null;
    return ((await res.json()) as { state?: string }).state ?? null;
  } catch {
    return null;
  }
}

/** Envoie un texte au numéro (E.164). Le service met les envois en file et les espace. */
export async function sendText(phoneE164: string, text: string) {
  if (!whatsappServiceConfigured())
    throw new Error("Service WhatsApp non configuré");
  const res = await call("/send", {
    method: "POST",
    body: JSON.stringify({ phone: phoneE164.replace(/\D/g, ""), text }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`WhatsApp ${res.status} : ${detail.slice(0, 200)}`);
  }
}

/** Pause entre deux messages côté app (le service espace aussi de son côté). */
export function spacing(ms = 2000) {
  return sleep(ms);
}
