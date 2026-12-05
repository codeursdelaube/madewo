import { Suspense } from "react";
import { ImportGuests } from "@/components/guests/ImportGuests";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { importGuests } from "../actions";

export default function ImportPage({
  params,
}: PageProps<"/evenements/[id]/invites/importer">) {
  return (
    <div className="mx-auto max-w-xl">
      <h2 className="font-display text-2xl font-semibold">
        Importer des invités
      </h2>
      <p className="mt-1 mb-4 text-sm text-base-content/75">
        Les doublons (même numéro) sont ignorés. Chaque invité est convié à
        toutes les cérémonies ; vous pourrez ajuster ensuite.
      </p>
      <Suspense fallback={<div className="skeleton h-96 w-full" />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  return (
    <ImportGuests
      action={importGuests.bind(null, id)}
      backHref={`/evenements/${id}/invites`}
    />
  );
}
