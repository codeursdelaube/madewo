import { redirect } from "next/navigation";
import { Suspense } from "react";
import { readAgentInvite } from "@/lib/agent-invite";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/config/plans";

export default function JoinAsAgentPage({
  params,
}: PageProps<"/scanner/rejoindre/[token]">) {
  return (
    <div className="mx-auto max-w-md">
      <Suspense fallback={<div className="skeleton h-48 w-full" />}>
        <Join params={params} />
      </Suspense>
    </div>
  );
}

async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await requireUser(`/scanner/rejoindre/${token}`);
  const invite = readAgentInvite(token);
  const event = invite
    ? await db.event.findUnique({
        where: { id: invite.e },
        select: {
          title: true,
          qrSecretVersion: true,
          subEvents: {
            where: { id: { in: invite.s } },
            select: { name: true },
          },
        },
      })
    : null;
  if (!invite || !event || event.qrSecretVersion !== invite.v) {
    return (
      <p className="rounded-box border-2 border-error bg-base-100 p-6 text-center">
        Ce lien d&apos;agent est invalide ou expiré. Demandez-en un nouveau aux
        mariés.
      </p>
    );
  }
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-6 text-center">
      <p className="eyebrow">Agent d&apos;accueil</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-primary">
        {event.title}
      </h1>
      <p className="mt-2 text-sm text-base-content/75">
        Vous scannerez les invités pour :{" "}
        {event.subEvents.map((s) => s.name).join(", ")}.
      </p>
      <form action={accept.bind(null, token)}>
        <button
          type="submit"
          className="btn btn-secondary mt-6 rounded-full px-8"
        >
          Accepter
        </button>
      </form>
    </div>
  );
}

async function accept(token: string) {
  "use server";
  const user = await requireUser();
  const invite = readAgentInvite(token);
  if (!invite) redirect("/scanner");
  // Lien émis avant une révocation des QR : refusé.
  const current = await db.event.findUnique({
    where: { id: invite.e },
    select: { qrSecretVersion: true },
  });
  if (!current || current.qrSecretVersion !== invite.v) redirect("/scanner");
  const subs = (
    await db.subEvent.findMany({
      where: { eventId: invite.e, id: { in: invite.s } },
      select: { id: true },
    })
  ).map((s) => s.id);
  const existing = await db.eventMember.findUnique({
    where: { eventId_profileId: { eventId: invite.e, profileId: user.id } },
  });
  if (!existing) {
    const event = await db.event.findUnique({
      where: { id: invite.e },
      select: {
        plan: true,
        _count: { select: { members: { where: { role: "SCANNER" } } } },
      },
    });
    const limit = PLANS.find((p) => p.key === event?.plan)?.scanAgents;
    if (!event || (limit !== null && event._count.members >= (limit ?? 0)))
      redirect("/scanner?complet=1");
    await db.eventMember.create({
      data: {
        eventId: invite.e,
        profileId: user.id,
        role: "SCANNER",
        subEventIds: subs,
      },
    });
  } else if (existing.role === "SCANNER") {
    await db.eventMember.update({
      where: { eventId_profileId: { eventId: invite.e, profileId: user.id } },
      data: { subEventIds: [...new Set([...existing.subEventIds, ...subs])] },
    });
  }
  redirect(subs.length === 1 ? `/scanner/${subs[0]}` : "/scanner");
}
