import { Suspense } from "react";
import { GuestForm } from "@/components/guests/GuestForm";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { CATEGORIES } from "@/lib/guests";
import { saveGuest } from "../actions";

export default function AddGuestPage({
  params,
}: PageProps<"/evenements/[id]/invites/ajouter">) {
  return (
    <div className="mx-auto max-w-xl">
      <h2 className="mb-4 font-display text-2xl font-semibold">
        Ajouter un invité
      </h2>
      <Suspense fallback={<div className="skeleton h-96 w-full" />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const subEvents = await db.subEvent.findMany({
    where: { eventId: id },
    orderBy: { startsAt: "asc" },
    select: { id: true, name: true },
  });
  return (
    <GuestForm
      action={saveGuest.bind(null, id, null)}
      subEvents={subEvents}
      categories={CATEGORIES}
      backHref={`/evenements/${id}/invites`}
      submitLabel="Ajouter"
      values={{
        name: "",
        phone: "",
        category: "",
        seats: 1,
        notes: "",
        subEventIds: subEvents.map((s) => s.id),
      }}
    />
  );
}
