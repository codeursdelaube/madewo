import type { Metadata } from "next";
import { Suspense } from "react";
import { UpgradeCard } from "@/components/events/UpgradeCard";
import { ActionForm } from "@/components/organisation/ActionForm";
import { SeatSelect } from "@/components/seating/SeatSelect";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { FEATURE_MIN_PLAN, planAllows } from "@/lib/plan-features";
import { allowedSeats } from "@/lib/scan/server";
import { autoSeat, deleteTable, saveTable, seatGuest } from "./actions";

export const metadata: Metadata = { title: "Plan de table" };

export default function TablesPage({
  params,
}: PageProps<"/evenements/[id]/tables">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <Tables params={params} />
    </Suspense>
  );
}

const input = "input input-sm w-full";

async function Tables({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: { plan: true },
  });
  if (!planAllows(event.plan, "seating"))
    return (
      <UpgradeCard
        eventId={id}
        plan={FEATURE_MIN_PLAN.seating}
        title="Plan de table"
        text="Créez vos tables, placez vos invités (ou laissez Madéwo les placer par catégorie). Le numéro de table s'affiche sur la page de l'invité et à l'entrée."
      />
    );

  const [tables, guests] = await Promise.all([
    db.seatingTable.findMany({
      where: { eventId: id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, capacity: true, shape: true },
    }),
    db.guest.findMany({
      where: { eventId: id, rsvp: { not: "NO" } },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        seats: true,
        rsvp: true,
        rsvpSeats: true,
        tableId: true,
      },
    }),
  ]);
  const used = new Map<string, number>();
  for (const g of guests)
    if (g.tableId)
      used.set(g.tableId, (used.get(g.tableId) ?? 0) + allowedSeats(g));
  const options = tables.map((t) => ({
    id: t.id,
    name: t.name,
    free: t.capacity - (used.get(t.id) ?? 0),
  }));
  const unseated = guests.filter((g) => !g.tableId);
  const totalSeats = guests.reduce((n, g) => n + allowedSeats(g), 0);
  const totalCapacity = tables.reduce((n, t) => n + t.capacity, 0);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-base-content/80">
          <strong>{tables.length}</strong> table{tables.length > 1 ? "s" : ""} ·{" "}
          {totalCapacity} places · {totalSeats} personnes attendues
          {unseated.length
            ? ` · ${unseated.length} invitation(s) sans table`
            : ""}
        </p>
        {tables.length && unseated.length ? (
          <form action={autoSeat.bind(null, id)}>
            <button
              type="submit"
              className="btn btn-secondary btn-sm rounded-full"
            >
              Placer automatiquement par catégorie
            </button>
          </form>
        ) : null}
      </div>
      {totalSeats > totalCapacity && tables.length ? (
        <p className="alert alert-warning alert-soft text-sm">
          Il manque {totalSeats - totalCapacity} place(s) : ajoutez une table ou
          augmentez une capacité.
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {tables.map((t) => {
          const seated = guests.filter((g) => g.tableId === t.id);
          const n = used.get(t.id) ?? 0;
          return (
            <li
              key={t.id}
              className="rounded-box border border-base-300 bg-base-100 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-semibold text-primary">
                    {t.name}
                  </p>
                  <p
                    className={`text-sm ${n > t.capacity ? "text-error" : "text-base-content/70"}`}
                  >
                    {t.shape === "RECT" ? "Rectangulaire" : "Ronde"} · {n}/
                    {t.capacity} places
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid size-12 shrink-0 place-items-center border-2 border-accent text-sm font-semibold ${t.shape === "RECT" ? "rounded-md" : "rounded-full"}`}
                >
                  {n}
                </span>
              </div>
              <progress
                className={`progress mt-3 w-full ${n >= t.capacity ? "progress-success" : "progress-secondary"}`}
                value={Math.min(n, t.capacity)}
                max={t.capacity}
                aria-label={`Remplissage de ${t.name}`}
              />
              {seated.length ? (
                <ul className="mt-3 grid gap-2">
                  {seated.map((g) => (
                    <li
                      key={g.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="min-w-0 truncate">
                        {g.name}
                        <span className="text-base-content/60">
                          {" "}
                          · {allowedSeats(g)} pl.
                          {g.category ? ` · ${g.category}` : ""}
                        </span>
                      </span>
                      <SeatSelect
                        action={seatGuest.bind(null, id, g.id)}
                        value={g.tableId}
                        tables={options}
                        label={`Table de ${g.name}`}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-base-content/60">
                  Aucun invité à cette table.
                </p>
              )}
              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-semibold">
                  Modifier la table
                </summary>
                <TableFields eventId={id} table={t} />
                <form
                  action={deleteTable.bind(null, id, t.id)}
                  className="mt-2"
                >
                  <button
                    type="submit"
                    className="btn btn-ghost btn-xs text-error"
                  >
                    Supprimer la table
                  </button>
                </form>
              </details>
            </li>
          );
        })}
      </ul>

      <details
        className="rounded-box border border-base-300 bg-base-100 p-4"
        open={!tables.length}
      >
        <summary className="cursor-pointer text-sm font-semibold">
          + Ajouter une table
        </summary>
        <TableFields eventId={id} table={null} nextIndex={tables.length + 1} />
      </details>

      {unseated.length ? (
        <section aria-labelledby="sans-table" className="grid gap-3">
          <h2 id="sans-table" className="font-display text-2xl font-semibold">
            Invités sans table
          </h2>
          <ul className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
            {unseated.map((g) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="font-semibold">{g.name}</span>
                  <span className="block text-xs text-base-content/60">
                    {allowedSeats(g)} place(s)
                    {g.category ? ` · ${g.category}` : ""}
                    {g.rsvp === "PENDING" ? " · sans réponse" : ""}
                  </span>
                </span>
                {tables.length ? (
                  <SeatSelect
                    action={seatGuest.bind(null, id, g.id)}
                    value={null}
                    tables={options}
                    label={`Table de ${g.name}`}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function TableFields({
  eventId,
  table,
  nextIndex = 1,
}: {
  eventId: string;
  table: { id: string; name: string; capacity: number; shape: string } | null;
  nextIndex?: number;
}) {
  return (
    <ActionForm
      action={saveTable.bind(null, eventId, table?.id ?? null)}
      submitLabel={table ? "Enregistrer" : "Ajouter"}
      resetOnSuccess={!table}
      className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end"
    >
      <label className="grid gap-1 text-sm">
        Nom
        <input
          name="name"
          required
          maxLength={40}
          defaultValue={table?.name ?? `Table ${nextIndex}`}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Places
        <input
          name="capacity"
          type="number"
          min={1}
          max={500}
          defaultValue={table?.capacity ?? 10}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Forme
        <select
          name="shape"
          defaultValue={table?.shape ?? "ROUND"}
          className="select select-sm w-full"
        >
          <option value="ROUND">Ronde</option>
          <option value="RECT">Rectangulaire</option>
        </select>
      </label>
    </ActionForm>
  );
}
