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
import { isMockPayments } from "@/lib/payments";
import { submitRsvp, startContribution } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/i/[token]">): Promise<Metadata> {
  const { token } = await params;
  const data = await loadGuestByToken(token);
  const base = { robots: { index: false, follow: false } } satisfies Metadata;
  if (!data) return { ...base, title: "Invitation" };
  const { event, subEvents } = data;
  const first = subEvents[0];
  const title = `${event.partnerOneName} & ${event.partnerTwoName} vous invitent`;
  const description = first
    ? `${formatDate(first.startsAt, event.timezone)}${event.city ? ` · ${event.city}` : ""} — ouvrez votre invitation personnelle.`
    : "Ouvrez votre invitation personnelle.";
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
      <p className="mt-12 flex items-center justify-center gap-2 text-xs text-base-content/60">
        <Logo className="size-4" /> Invitation créée avec Madéwo
      </p>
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
  const firstName = guest.name.split(/\s+/)[0];

  return (
    <div className="mx-auto max-w-md">
      <p className="text-center text-sm text-base-content/75">
        Cher·e {guest.name},
      </p>
      <h1 className="mt-1 mb-6 text-center font-display text-3xl font-semibold text-primary">
        vous êtes invité·e
      </h1>

      <EnvelopeReveal
        initials={`${event.partnerOneName[0]}${event.partnerTwoName[0]}`}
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
            heading="Ont la joie de vous convier à leur mariage"
            names={[event.partnerOneName, event.partnerTwoName]}
            date={first ? formatDate(first.startsAt, tz) : ""}
            time={
              first
                ? `${formatTime(first.startsAt, tz)}${event.city ? ` · ${event.city}` : ""}`
                : ""
            }
            invite={`${firstName}, votre présence nous honorerait`}
          />
        )}
      </EnvelopeReveal>

      <section aria-labelledby="programme" className="mt-10">
        <h2
          id="programme"
          className="text-center font-display text-2xl font-semibold"
        >
          Votre programme
        </h2>
        <ol className="mt-4 grid gap-3">
          {subEvents.map((s) => {
            const maps =
              s.mapsUrl ??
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
                  {formatDate(s.startsAt, tz)} ·{" "}
                  <strong>{formatTime(s.startsAt, tz)}</strong>
                </p>
                <p className="mt-1 text-sm text-base-content/80">
                  {s.venueName} — {s.address}
                </p>
                {s.dressCode ? (
                  <p className="mt-1 text-xs text-base-content/70">
                    Tenue : {s.dressCode}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={maps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-xs rounded-full"
                  >
                    Itinéraire
                  </a>
                  <a
                    href={`/i/${token}/calendrier?ceremonie=${s.id}`}
                    className="btn btn-ghost btn-xs rounded-full"
                  >
                    Ajouter au calendrier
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
          Serez-vous des nôtres ?
        </h2>
        <RsvpForm
          action={submitRsvp.bind(null, token)}
          maxSeats={guest.seats}
          closed={closed}
          current={{
            rsvp: guest.rsvp,
            seats: guest.rsvpSeats,
            message: guest.rsvpMessage,
          }}
        />
        {event.rsvpDeadline && !closed ? (
          <p className="mt-3 text-center text-xs text-base-content/60">
            Réponse souhaitée avant le {formatDate(event.rsvpDeadline, tz)}
          </p>
        ) : null}
      </section>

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
            <p className="eyebrow text-accent">Votre pass d&apos;entrée</p>
            <h2 id="pass" className="font-script text-4xl">
              {event.partnerOneName} &amp; {event.partnerTwoName}
            </h2>
            <p className="text-sm opacity-90">
              {guest.name} · {guest.rsvpSeats ?? guest.seats} personne(s)
            </p>
          </div>
          <div className="bg-white p-6">
            <div
              className="mx-auto w-full max-w-64"
              role="img"
              aria-label="QR code personnel à présenter à l'entrée"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <p className="mt-3 text-center text-xs text-[#2B1A1D]/70">
              Présentez ce code à l&apos;accueil. Il fonctionne même sans
              connexion.
            </p>
          </div>
          <div className="flex justify-center gap-2 p-4">
            <a
              href={`/i/${token}/qr`}
              download
              className="btn btn-accent btn-sm rounded-full"
            >
              Enregistrer le QR
            </a>
            <a
              href={`/i/${token}/calendrier`}
              className="btn btn-ghost btn-sm rounded-full text-primary-content"
            >
              Tout ajouter au calendrier
            </a>
          </div>
        </section>
      ) : null}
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
