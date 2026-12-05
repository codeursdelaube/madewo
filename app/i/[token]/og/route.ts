import { renderCardPng } from "@/lib/cards/render";
import type { CardTexts } from "@/lib/cards/templates";
import { loadGuestByToken } from "@/lib/guest-page";

/** Image d'aperçu WhatsApp/Facebook (1200×630) de la carte publiée. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/i/[token]/og">,
) {
  const { token } = await ctx.params;
  const data = await loadGuestByToken(token);
  const card = data?.event.cards[0];
  if (!data || !card)
    return Response.redirect(
      new URL("/hero/hero-bague.jpg", _request.url),
      302,
    );
  const png = await renderCardPng(
    {
      templateKey: card.templateKey,
      texts: card.texts as CardTexts,
      portraitUrl: card.portraitUrl,
    },
    "og",
  );
  return new Response(png, {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=3600",
    },
  });
}
