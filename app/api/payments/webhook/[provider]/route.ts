import { getProviderByName } from "@/lib/payments";
import { applyWebhook } from "@/lib/payments/process";

/**
 * Webhook des agrégateurs : seule source de vérité pour activer un forfait ou créditer une
 * contribution. Idempotent par providerRef (voir applyWebhook).
 */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/payments/webhook/[provider]">,
) {
  const { provider: name } = await ctx.params;
  const provider = getProviderByName(name);
  if (!provider)
    return Response.json({ error: "unknown_provider" }, { status: 404 });

  const events = await provider.verifyWebhook(request);
  if (!events) {
    // SasPay teste l'URL (sans signature) avant d'enregistrer le webhook : on répond 200 pour
    // que l'enregistrement aboutisse, mais RIEN n'est traité sans signature valide.
    if (provider.acceptsUnsignedProbe) {
      console.warn(`[webhook ${provider.name}] requête non signée ignorée`);
      return Response.json({ received: false, reason: "invalid_signature" });
    }
    return Response.json({ error: "invalid_signature" }, { status: 401 });
  }

  let changed = false;
  for (const event of events) {
    const result = await applyWebhook(provider.name, event);
    if (!result.ok && events.length === 1)
      return Response.json({ error: result.reason }, { status: 404 });
    if (result.ok && result.changed) changed = true;
  }
  // 200 même si déjà traité : l'agrégateur arrête de réessayer.
  return Response.json({ received: true, changed });
}

/** Test de disponibilité de l'URL (GET/HEAD) par l'agrégateur. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/payments/webhook/[provider]">,
) {
  const { provider: name } = await ctx.params;
  return getProviderByName(name)
    ? Response.json({ ok: true })
    : Response.json({ error: "unknown_provider" }, { status: 404 });
}

export const HEAD = GET;
