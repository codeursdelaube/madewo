import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { deleteSubEvent, saveSubEvent } from "@/app/(app)/evenements/actions";
import { SubEventForm } from "@/components/events/SubEventForm";
import { isUuid, MANAGERS, requireEventRole } from "@/lib/auth";
import { utcToZonedInput } from "@/lib/dates";
import { db } from "@/lib/db";

export default function EditSubEventPage({
  params,
}: PageProps<"/evenements/[id]/ceremonies/[subId]">) {
  return (
    <>
      <h2 className="mb-4 font-display text-2xl font-semibold">
        Modifier la cérémonie
      </h2>
      <Suspense fallback={<div className="skeleton h-80 w-full" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}

async function Form({
  params,
}: {
  params: Promise<{ id: string; subId: string }>;
}) {
  const { id, subId } = await params;
  await requireEventRole(id, MANAGERS);
  if (!isUuid(subId)) notFound();
  const sub = await db.subEvent.findFirst({
    where: { id: subId, eventId: id },
    include: {
      event: {
        select: { timezone: true, _count: { select: { subEvents: true } } },
      },
    },
  });
  if (!sub) notFound();
  const canDelete = sub.event._count.subEvents > 1;
  return (
    <SubEventForm
      action={saveSubEvent.bind(null, id, subId)}
      backHref={`/evenements/${id}`}
      onDelete={canDelete ? deleteAndBack.bind(null, id, subId) : undefined}
      values={{
        kind: sub.kind,
        name: sub.name,
        startsAt: utcToZonedInput(sub.startsAt, sub.event.timezone),
        venueName: sub.venueName,
        address: sub.address,
        mapsUrl: sub.mapsUrl ?? "",
        dressCode: sub.dressCode ?? "",
      }}
    />
  );
}

async function deleteAndBack(eventId: string, subId: string) {
  "use server";
  await deleteSubEvent(eventId, subId);
  redirect(`/evenements/${eventId}`);
}
