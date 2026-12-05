import { Suspense } from "react";
import { saveSubEvent } from "@/app/(app)/evenements/actions";
import { SubEventForm } from "@/components/events/SubEventForm";
import { MANAGERS, requireEventRole } from "@/lib/auth";

export default function NewSubEventPage({
  params,
}: PageProps<"/evenements/[id]/ceremonies/nouvelle">) {
  return (
    <>
      <h2 className="mb-4 font-display text-2xl font-semibold">
        Nouvelle cérémonie
      </h2>
      <Suspense fallback={<div className="skeleton h-80 w-full" />}>
        <Form params={params} />
      </Suspense>
    </>
  );
}

async function Form({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  return (
    <SubEventForm
      action={saveSubEvent.bind(null, id, null)}
      backHref={`/evenements/${id}`}
      values={{
        kind: "RECEPTION",
        name: "",
        startsAt: "",
        venueName: "",
        address: "",
        mapsUrl: "",
        dressCode: "",
      }}
    />
  );
}
