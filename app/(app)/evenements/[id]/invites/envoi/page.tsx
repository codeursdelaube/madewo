import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BurstSender } from "@/components/guests/BurstSender";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { guestLink } from "@/lib/links";
import { asGuestLocale, intlLocale } from "@/lib/i18n/guest";
import { invitationMessage, waLink } from "@/lib/whatsapp";
import { AutoSender } from "@/components/guests/AutoSender";
import { planAllows } from "@/lib/plan-features";
import { NOT_CONNECTED, autoSendAvailable } from "@/lib/whatsapp-auto/jobs";
import { connectionState } from "@/lib/whatsapp-auto/service";
import { autoSendInvitations, markInvited, setAutoReminders } from "../actions";

export default function BurstPage({
  params,
}: PageProps<"/evenements/[id]/invites/envoi">) {
  return (
    <div className="mx-auto max-w-md">
      <h2 className="mb-4 font-display text-2xl font-semibold">
        Envoi en rafale
      </h2>
      <Suspense fallback={<div className="skeleton h-80 w-full" />}>
        <Burst params={params} />
      </Suspense>
    </div>
  );
}

async function Burst({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      status: true,
      plan: true,
      autoReminders: true,
      partnerOneName: true,
      partnerTwoName: true,
      timezone: true,
      rsvpDeadline: true,
      locale: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { startsAt: true },
      },
      guests: {
        where: { invitedAt: null, phone: { not: null } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, phone: true, token: true },
      },
    },
  });
  if (event.status !== "ACTIVE") redirect(`/evenements/${id}/paiement`);
  const date = event.subEvents[0]
    ? formatDate(
        event.subEvents[0].startsAt,
        event.timezone,
        intlLocale(asGuestLocale(event.locale)),
      )
    : undefined;
  const deadline = event.rsvpDeadline
    ? formatDate(
        event.rsvpDeadline,
        event.timezone,
        intlLocale(asGuestLocale(event.locale)),
      )
    : undefined;
  const items = event.guests.map((g) => ({
    id: g.id,
    name: g.name,
    phone: g.phone!,
    waHref: waLink(
      g.phone,
      invitationMessage({
        guestName: g.name,
        one: event.partnerOneName,
        two: event.partnerTwoName,
        link: guestLink(g.token),
        date,
        deadline,
        locale: event.locale,
      }),
    ),
  }));
  const auto = autoSendAvailable(event.plan);
  const connected = auto ? (await connectionState()) === "open" : false;
  return (
    <div className="grid gap-6">
      {auto ? (
        <section className="grid gap-4 rounded-box border border-success/40 bg-base-100 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold">
              Envoi automatique
            </h2>
            <span
              className={`badge ${connected ? "badge-success" : "badge-warning"}`}
            >
              {connected ? "WhatsApp connecté" : "WhatsApp non connecté"}
            </span>
          </div>
          {!connected ? (
            <p className="text-sm text-base-content/75">{NOT_CONNECTED}</p>
          ) : null}
          <AutoSender
            action={autoSendInvitations.bind(null, id)}
            pending={items.length}
          />
          <form
            action={setAutoReminders.bind(null, id)}
            className="flex flex-wrap items-center gap-3 border-t border-base-300 pt-4"
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={event.autoReminders}
                className="checkbox checkbox-success checkbox-sm"
              />
              Rappels automatiques : relance à J-14 des invités sans réponse,
              puis J-7, J-1 et le matin même (avec l&apos;itinéraire).
            </label>
            <button
              type="submit"
              className="btn btn-outline btn-xs rounded-full"
            >
              Enregistrer
            </button>
          </form>
        </section>
      ) : planAllows(event.plan, "souvenirs") ? (
        <p className="alert alert-info alert-soft text-sm">
          L&apos;envoi automatique et les rappels arrivent bientôt sur votre
          forfait Premium. En attendant, l&apos;envoi en rafale ci-dessous reste
          disponible.
        </p>
      ) : null}
      <BurstSender
        items={items}
        backHref={`/evenements/${id}/invites`}
        markInvited={markInvited.bind(null, id)}
      />
    </div>
  );
}
