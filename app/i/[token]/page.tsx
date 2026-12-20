import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BROWSER_FONTS, CardArtwork } from "@/components/card/CardArtwork";
import { InvitationCardPreview } from "@/components/card/InvitationCardPreview";
import { ScaledCard } from "@/components/card/ScaledCard";
import { getTemplate, type CardTexts } from "@/lib/cards/templates";
import { signedUrl } from "@/lib/storage";
import { EnvelopeReveal } from "@/components/guest/EnvelopeReveal";
import { RsvpForm } from "@/components/guest/RsvpForm";
import { Logo } from "@/components/ui/Logo";
import { defaultCardStyle } from "@/lib/card-style";
import { formatDate, formatTime } from "@/lib/dates";
import { loadGuestByToken } from "@/lib/guest-page";
import { guestQrValue, qrSvg } from "@/lib/qr/server";
import { FEATURES } from "@/config/features";
import { ContributeForm } from "@/components/pot/ContributeForm";
import { formatXof, POT_COMMISSION_RATE } from "@/config/plans";
import { db } from "@/lib/db";
import { HtmlLang } from "@/components/landing/HtmlLang";
import { asGuestLocale, guestDictionary, intlLocale } from "@/lib/i18n/guest";
import { AlbumUpload } from "@/components/guest/AlbumUpload";
import { WishForm } from "@/components/guest/WishForm";
import { isMockPayments } from "@/lib/payments";
import { planAllows } from "@/lib/plan-features";
import { startContribution, submitRsvp, submitWish } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/i/[token]">): Promise<Metadata> {
  const { token } = await params;
  const data = await loadGuestByToken(token);
  const base = { robots: { index: false, follow: false } } satisfies Metadata;
  if (!data) return { ...base, title: "Invitation" };
  const { event, subEvents } = data;
  const first = subEvents[0];
  const g = guestDictionary(event.locale);
  const title = g.metaTitle(event.partnerOneName, event.partnerTwoName);
  const description = g.metaDescription(
    first
      ? `${formatDate(first.startsAt, event.timezone, intlLocale(asGuestLocale(event.locale)))}${event.city ? ` · ${event.city}` : ""}`
      : "",
  );
  return {
    ...base,
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          // ?v= change à chaque modification de la carte : WhatsApp garde sinon l'ancien aperçu.
          url: event.cards.length
            ? `/i/${token}/og?v=${event.cards[0].updatedAt.getTime().toString(36)}`
            : "/hero/hero-kente.jpg",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
  };
}

export default function GuestInvitationPage({
  params,
}: PageProps<"/i/[token]">) {
  return (
    <main className="min-h-svh bg-[radial-gradient(120%_60%_at_50%_0%,#FBEFEF_0%,#FFFBF7_60%)] px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-16">
      <Suspense fallback={<GuestSkeleton />}>
        <Invitation params={params} />
      </Suspense>
    </main>
  );
}

async function Invitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await loadGuestByToken(token);
  if (!data) notFound();
  const { guest, event, subEvents, rsvpClosed: closed } = data;
  const first = subEvents[0];
  const tz = event.timezone;
  const card = event.cards[0] ?? null;
  const pot =
    FEATURES.pot && event.potEnabled
      ? await db.pot.findUnique({ where: { eventId: event.id } })
      : null;
  const potStats = pot
    ? await db.contribution.aggregate({
        where: { potId: pot.id },
        _sum: { amount: true },
        _count: { _all: true },
      })
    : null;
  const potRecent = pot?.showNames
    ? await db.contribution.findMany({
        where: { potId: pot.id, anonymous: false },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, displayName: true, amount: true },
      })
    : [];
  const portrait = card?.portraitUrl
    ? await signedUrl("cartes", card.portraitUrl, 6 * 3600)
    : null;
  const qr =
    guest.rsvp === "YES"
      ? await qrSvg(await guestQrValue(event, guest.shortCode))
      : null;
  const souvenirs = planAllows(event.plan, "souvenirs");
  const albumPhotos = souvenirs
    ? await Promise.all(
        (
          await db.albumPhoto.findMany({
            where: { eventId: event.id },
            orderBy: { createdAt: "desc" },
            take: 12,
            select: { id: true, url: true },
          })
        ).map(async (p) => ({
          id: p.id,
          src: await signedUrl("album", p.url, 3600),
        })),
      )
    : [];
  const firstName = guest.name.split(/\s+/)[0];
  const locale = asGuestLocale(event.locale);
  const g = guestDictionary(locale);
  const il = intlLocale(locale);

  return (
    <div className="mx-auto max-w-md">
      {locale !== "fr" ? <HtmlLang lang={locale} /> : null}
      <p className="text-center text-sm text-base-content/75">
        {g.dear(guest.name)}
      </p>
      <h1 className="mt-1 mb-6 text-center font-display text-3xl font-semibold text-primary">
        {g.invited}
      </h1>

      <EnvelopeReveal
        initials={`${event.partnerOneName[0]}${event.partnerTwoName[0]}`}
        openLabel={g.openEnvelope}
        tapLabel={g.tapToOpen}
      >
        {card ? (
          <ScaledCard format="story" className="rounded-[1.2rem] shadow-2xl">
            <CardArtwork
              template={getTemplate(card.templateKey)}
              texts={card.texts as CardTexts}
              portrait={portrait}
              format="story"
              fonts={BROWSER_FONTS}
            />
          </ScaledCard>
        ) : (
          <InvitationCardPreview
            styleKey={defaultCardStyle(first?.kind)}
            heading={g.defaultHeading}
            names={[event.partnerOneName, event.partnerTwoName]}
            date={first ? formatDate(first.startsAt, tz, il) : ""}
            time={
              first
                ? `${formatTime(first.startsAt, tz, il)}${event.city ? ` · ${event.city}` : ""}`
                : ""
            }
            invite={g.defaultInvite(firstName)}
          />
        )}
      </EnvelopeReveal>

      <section aria-labelledby="programme" className="mt-10">
        <h2
          id="programme"
          className="text-center font-display text-2xl font-semibold"
        >
          {g.programme}
        </h2>
        <ol className="mt-4 grid gap-3">
          {subEvents.map((s) => {
            const safeMapsUrl =
              s.mapsUrl && /^https?:\/\//i.test(s.mapsUrl) ? s.mapsUrl : null;
            const maps =
              safeMapsUrl ??
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.venueName}, ${s.address}${event.city ? `, ${event.city}` : ""}`)}`;
            return (
              <li
                key={s.id}
                className="rounded-box border border-base-300 bg-base-100 p-4"
              >
                <p className="font-display text-xl font-semibold text-primary">
                  {s.name}
                </p>
                <p className="text-sm">
                  {formatDate(s.startsAt, tz, il)} ·{" "}
                  <strong>{formatTime(s.startsAt, tz, il)}</strong>
                </p>
                <p className="mt-1 text-sm text-base-content/80">
                  {s.venueName} — {s.address}
                </p>
                {s.dressCode ? (
                  <p className="mt-1 text-xs text-base-content/70">
                    {g.dressCode(s.dressCode)}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={maps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-xs rounded-full"
                  >
                    {g.directions}
                  </a>
                  <a
                    href={`/i/${token}/calendrier?ceremonie=${s.id}`}
                    className="btn btn-ghost btn-xs rounded-full"
                  >
                    {g.addToCalendar}
                  </a>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        aria-labelledby="rsvp"
        className="mt-10 rounded-box border border-accent bg-base-100 p-5"
      >
        <h2
          id="rsvp"
          className="mb-4 text-center font-display text-2xl font-semibold"
        >
          {g.rsvpTitle}
        </h2>
        <RsvpForm
          action={submitRsvp.bind(null, token)}
          maxSeats={guest.seats}
          closed={closed}
          labels={{
            ...g.rsvp,
            seats: g.rsvp.seats(guest.seats),
            people: g.people(guest.rsvpSeats ?? guest.seats),
          }}
          current={{
            rsvp: guest.rsvp,
            seats: guest.rsvpSeats,
            message: guest.rsvpMessage,
          }}
        />
        {event.rsvpDeadline && !closed ? (
          <p className="mt-3 text-center text-xs text-base-content/60">
            {g.replyBefore(formatDate(event.rsvpDeadline, tz, il))}
          </p>
        ) : null}
      </section>

      {souvenirs ? (
        <>
          <section
            aria-labelledby="mur"
            className="mt-10 rounded-box border border-base-300 bg-base-100 p-5"
          >
            <h2
              id="mur"
              className="text-center font-display text-2xl font-semibold"
            >
              {g.wall.title}
            </h2>
            <p className="mt-1 mb-4 text-center text-sm text-base-content/75">
              {g.wall.intro}
            </p>
            <WishForm
              action={submitWish.bind(null, token)}
              labels={{
                placeholder: g.wall.placeholder,
                send: g.wall.send,
                sent: g.wall.sent,
              }}
            />
          </section>
          <section
            aria-labelledby="album"
            className="mt-10 rounded-box border border-base-300 bg-base-100 p-5"
          >
            <h2
              id="album"
              className="text-center font-display text-2xl font-semibold"
            >
              {g.album.title}
            </h2>
            <p className="mt-1 mb-4 text-center text-sm text-base-content/75">
              {g.album.intro}
            </p>
            <AlbumUpload
              token={token}
              labels={{
                add: g.album.add,
                sending: g.album.sending(0, 0).replace("0/0", "{done}/{total}"),
                doneOne: g.album.done(1),
                doneMany: g.album.done(2).replace("2", "{n}"),
                error: g.album.error,
              }}
            />
            {albumPhotos.length ? (
              <ul className="mt-4 grid grid-cols-3 gap-2">
                {albumPhotos.map((p) =>
                  p.src ? (
                    <li key={p.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- URL signée courte, pas d'optimiseur */}
                      <img
                        src={p.src}
                        alt=""
                        loading="lazy"
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                    </li>
                  ) : null,
                )}
              </ul>
            ) : (
              <p className="mt-3 text-center text-xs text-base-content/60">
                {g.album.empty}
              </p>
            )}
          </section>
        </>
      ) : null}

      {pot ? (
        <section
          aria-labelledby="cagnotte"
          className="mt-10 rounded-box border border-base-300 bg-base-100 p-5"
        >
          <h2
            id="cagnotte"
            className="text-center font-display text-2xl font-semibold"
          >
            {pot.title}
          </h2>
          {pot.showAmounts && potStats ? (
            <div className="mt-2 text-center text-sm text-base-content/75">
              {formatXof(potStats._sum.amount ?? 0)} réunis ·{" "}
              {potStats._count._all} participation(s)
              {pot.goalAmount ? (
                <progress
                  className="progress progress-secondary mt-2 w-full"
                  value={Math.min(potStats._sum.amount ?? 0, pot.goalAmount)}
                  max={pot.goalAmount}
                  aria-label="Progression"
                />
              ) : null}
            </div>
          ) : null}
          {potRecent.length ? (
            <p className="mt-2 text-center text-xs text-base-content/70">
              Merci à{" "}
              {potRecent
                .map((c) =>
                  pot.showAmounts
                    ? `${c.displayName} (${formatXof(c.amount)})`
                    : c.displayName,
                )
                .join(", ")}
            </p>
          ) : null}
          <div className="mt-4">
            <ContributeForm
              action={startContribution.bind(null, token)}
              minAmount={pot.minAmount}
              commissionRate={POT_COMMISSION_RATE}
              defaultName={guest.name}
              simulated={isMockPayments()}
            />
          </div>
        </section>
      ) : null}

      {qr ? (
        <section
          aria-labelledby="pass"
          className="mt-10 overflow-hidden rounded-3xl bg-primary text-primary-content shadow-xl"
        >
          <div className="p-5 text-center">
            <p className="eyebrow text-accent">{g.passEyebrow}</p>
            <h2 id="pass" className="font-script text-4xl">
              {event.partnerOneName} &amp; {event.partnerTwoName}
            </h2>
            <p className="text-sm opacity-90">
              {guest.name} · {g.people(guest.rsvpSeats ?? guest.seats)}
            </p>
            {guest.table ? (
              <p className="mt-2 inline-block rounded-full bg-accent/25 px-4 py-1 font-semibold">
                {g.table(guest.table.name)}
              </p>
            ) : null}
          </div>
          <div className="bg-white p-6">
            <div
              className="mx-auto w-full max-w-64"
              role="img"
              aria-label={g.qrAria}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <p className="mt-3 text-center text-xs text-[#2B1A1D]/70">
              {g.qrHint}
            </p>
          </div>
          <div className="flex justify-center gap-2 p-4">
            <a
              href={`/i/${token}/qr`}
              download
              className="btn btn-accent btn-sm rounded-full"
            >
              {g.saveQr}
            </a>
            <a
              href={`/i/${token}/calendrier`}
              className="btn btn-ghost btn-sm rounded-full text-primary-content"
            >
              {g.addAllToCalendar}
            </a>
          </div>
        </section>
      ) : null}
      <p className="mt-12 flex items-center justify-center gap-2 text-xs text-base-content/60">
        <Logo className="size-4" /> {g.madeWith}
      </p>
    </div>
  );
}

function GuestSkeleton() {
  return (
    <div className="mx-auto max-w-md" aria-busy="true">
      <div className="skeleton mx-auto h-4 w-40" />
      <div className="skeleton mx-auto mt-3 mb-6 h-8 w-56" />
      <div className="skeleton mx-auto aspect-9/16 w-full max-w-[22rem] rounded-3xl" />
    </div>
  );
}
