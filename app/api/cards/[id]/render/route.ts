import { getCurrentUser, isUuid } from "@/lib/auth";
import { renderCardPdf, renderCardPng } from "@/lib/cards/render";
import {
  CARD_FORMATS,
  type CardFormat,
  type CardTexts,
} from "@/lib/cards/templates";
import { db } from "@/lib/db";

export const maxDuration = 60;

/** Export d'une carte : ?format=story|post|og (PNG) ou a5 (PDF). Réservé aux organisateurs. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/cards/[id]/render">,
) {
  const { id } = await ctx.params;
  const format = (new URL(request.url).searchParams.get("format") ??
    "story") as CardFormat;
  if (!isUuid(id) || !(format in CARD_FORMATS))
    return new Response("Requête invalide", { status: 400 });
  const user = await getCurrentUser();
  if (!user) return new Response("Non connecté", { status: 401 });
  const card = await db.card.findUnique({
    where: { id },
    include: {
      event: {
        select: {
          members: {
            where: {
              profileId: user.id,
              role: { in: ["OWNER", "CO_ORGANIZER"] },
            },
          },
        },
      },
    },
  });
  if (!card || !card.event.members.length)
    return new Response("Introuvable", { status: 404 });

  const input = {
    templateKey: card.templateKey,
    texts: card.texts as CardTexts,
    portraitUrl: card.portraitUrl,
  };
  const rawName =
    `carte-${(card.texts as CardTexts).one}-${(card.texts as CardTexts).two}-${format}`
      .normalize("NFD")
      .replace(/[^\w-]+/g, "")
      .toLowerCase()
      .slice(0, 80);
  const name = rawName || `carte-${format}`;
  if (format === "a5") {
    const pdf = await renderCardPdf(input);
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${name}.pdf"`,
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  }
  const png = await renderCardPng(input, format);
  const inline = new URL(request.url).searchParams.has("apercu");
  return new Response(png, {
    headers: {
      "content-type": "image/png",
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${name}.png"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
