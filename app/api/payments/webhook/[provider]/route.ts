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

  const event = await provider.verifyWebhook(request);
  if (!event)
    return Response.json({ error: "invalid_signature" }, { status: 401 });

  const result = await applyWebhook(provider.name, event);
  if (!result.ok)
    return Response.json({ error: result.reason }, { status: 404 });
  // 200 même si déjà traité : l'agrégateur arrête de réessayer.
  return Response.json({ received: true, changed: result.changed });
}
