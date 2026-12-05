import "server-only";

import { headers } from "next/headers";

/** Hôtes acceptés : le domaine public, les URL du déploiement Vercel en cours, et le local. */
function trustedHosts() {
  const hosts = new Set<string>();
  const app = process.env.NEXT_PUBLIC_APP_URL;
  if (app) {
    try {
      hosts.add(new URL(app).host);
    } catch {
      // URL mal formée : ignorée.
    }
  }
  for (const v of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ])
    if (v) hosts.add(v);
  return hosts;
}

function isLocal(host: string) {
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}

/**
 * Origine publique (https://domaine) pour les URL de retour et de webhook.
 * L'en-tête Host vient du client : on ne le suit que s'il désigne un hôte de confiance,
 * sinon un attaquant pourrait faire pointer un retour de paiement (ou un webhook) vers son site.
 */
export async function requestOrigin() {
  const fallback = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return fallback;
  const local = isLocal(host);
  if (!local && !trustedHosts().has(host)) return fallback;
  const proto = local ? "http" : "https";
  return `${proto}://${host}`;
}
