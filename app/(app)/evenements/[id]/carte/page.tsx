import type { Metadata } from "next";
import { Suspense } from "react";
import { CardStudio } from "@/components/card/CardStudio";
import { CULTURES } from "@/lib/ai/cultures";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { defaultCardStyle } from "@/lib/card-style";
import type { CardTexts } from "@/lib/cards/templates";
import { formatDate, formatTime } from "@/lib/dates";
import { asGuestLocale, intlLocale } from "@/lib/i18n/guest";
import { db } from "@/lib/db";
import { signedUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Carte" };

export default function CartePage({
  params,
}: PageProps<"/evenements/[id]/carte">) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
          <div className="skeleton aspect-9/16 w-full" />
          <div className="skeleton h-96 w-full" />
        </div>
      }
    >
      <Studio params={params} />
    </Suspense>
  );
}

const STYLE_TO_TEMPLATE = {
  dot: "dot-royal",
  mairie: "mairie-ivoire",
  eglise: "eglise-lumiere",
  reception: "reception-nuit",
} as const;

async function Studio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      plan: true,
      aiQuota: true,
      partnerOneName: true,
      partnerTwoName: true,
      city: true,
      locale: true,
      timezone: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { kind: true, startsAt: true, venueName: true },
      },
      cards: {
        orderBy: { createdAt: "asc" },
        take: 1,
        include: {
          generations: {
            where: { status: "DONE" },
            orderBy: { createdAt: "desc" },
            take: 8,
            select: { id: true, outputUrl: true },
          },
        },
      },
    },
  });
  const card = event.cards[0];
  const first = event.subEvents[0];
  // Textes de départ dans la langue des invitations (modifiables dans le studio).
  const en = event.locale === "en";
  const il = intlLocale(asGuestLocale(event.locale));
  const defaults: CardTexts = {
    heading: en
      ? "Joyfully invite you to their wedding"
      : "Ont la joie de vous inviter à leur mariage",
    one: event.partnerOneName,
    two: event.partnerTwoName,
    date: first ? formatDate(first.startsAt, event.timezone, il) : "",
    time: first
      ? `${formatTime(first.startsAt, event.timezone, il)}${event.city ? ` · ${event.city}` : ""}`
      : "",
    venue: first?.venueName ?? "",
    invite: en
      ? "Your presence would honour us"
      : "Votre présence nous honorerait",
  };
  const [portrait, history] = await Promise.all([
    card?.portraitUrl ? signedUrl("cartes", card.portraitUrl) : null,
    Promise.all(
      (card?.generations ?? []).map(async (g) => ({
        id: g.id,
        url: g.outputUrl ? await signedUrl("cartes", g.outputUrl) : null,
      })),
    ),
  ]);

  return (
    <CardStudio
      eventId={id}
      initial={{
        cardId: card?.id ?? null,
        templateKey:
          card?.templateKey ?? STYLE_TO_TEMPLATE[defaultCardStyle(first?.kind)],
        texts: (card?.texts as CardTexts | undefined) ?? defaults,
        portrait,
        published: card?.isPublished ?? false,
      }}
      premiumAllowed={event.plan === "PREMIUM"}
      aiQuota={event.aiQuota}
      active={event.status === "ACTIVE"}
      cultures={CULTURES.map(({ key, label, region }) => ({
        key,
        label,
        region,
      }))}
      history={history}
    />
  );
}
