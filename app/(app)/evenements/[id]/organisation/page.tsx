import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { UpgradeCard } from "@/components/events/UpgradeCard";
import { ActionForm } from "@/components/organisation/ActionForm";
import { formatXof } from "@/config/plans";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { VENDOR_KINDS, checklistFor } from "@/lib/checklist";
import { formatShortDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { FEATURE_MIN_PLAN, planAllows } from "@/lib/plan-features";
import { waLink } from "@/lib/whatsapp";
import {
  addTask,
  deleteBudgetItem,
  deleteTask,
  deleteVendor,
  saveBudgetItem,
  saveVendor,
  toggleTask,
} from "./actions";

export const metadata: Metadata = { title: "Organisation" };

export default function OrganisationPage({
  params,
}: PageProps<"/evenements/[id]/organisation">) {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <Organisation params={params} />
    </Suspense>
  );
}

const input = "input input-sm w-full";

async function Organisation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireEventRole(id, MANAGERS);
  await connection();
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: {
      plan: true,
      timezone: true,
      subEvents: {
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { startsAt: true },
      },
    },
  });
  if (!planAllows(event.plan, "organisation"))
    return (
      <UpgradeCard
        eventId={id}
        plan={FEATURE_MIN_PLAN.organisation}
        title="Budget, checklist et prestataires"
        text="Suivez ce qui est prévu, dépensé et reste à payer, cochez les tâches de J-180 à J+7 et gardez les contacts de vos prestataires au même endroit."
      />
    );

  const kinds = (
    await db.subEvent.findMany({
      where: { eventId: id },
      select: { kind: true },
    })
  ).map((s) => s.kind);
  // Checklist préremplie à la première visite (un seul remplissage, même en double onglet).
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`select pg_advisory_xact_lock(hashtext(${`checklist:${id}`}))::text as locked`;
    if (await tx.checklistTask.count({ where: { eventId: id } })) return;
    await tx.checklistTask.createMany({
      data: checklistFor(kinds).map((t) => ({
        eventId: id,
        label: t.label,
        dueOffsetDays: t.offset,
      })),
    });
  });

  const [tasks, budget, vendors] = await Promise.all([
    db.checklistTask.findMany({
      where: { eventId: id },
      orderBy: [{ dueOffsetDays: "asc" }, { label: "asc" }],
    }),
    db.budgetItem.findMany({
      where: { eventId: id },
      orderBy: { label: "asc" },
      include: { vendor: { select: { name: true } } },
    }),
    db.vendor.findMany({
      where: { eventId: id },
      orderBy: [{ kind: "asc" }, { name: "asc" }],
    }),
  ]);

  const wedding = event.subEvents[0]?.startsAt ?? null;
  const now = new Date().getTime();
  const due = (offset: number) =>
    wedding ? new Date(wedding.getTime() + offset * 86_400_000) : null;
  const doneCount = tasks.filter((t) => t.done).length;
  const planned = budget.reduce((n, b) => n + b.planned, 0);
  const spent = budget.reduce((n, b) => n + b.spent, 0);
  const toPayVendors = vendors.reduce(
    (n, v) => n + Math.max(0, v.total - v.deposit),
    0,
  );

  return (
    <div className="grid gap-8">
      {/* Résumé */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tâches faites" value={`${doneCount}/${tasks.length}`} />
        <Stat label="Budget prévu" value={formatXof(planned)} />
        <Stat label="Déjà dépensé" value={formatXof(spent)} />
        <Stat label="Reste aux prestataires" value={formatXof(toPayVendors)} />
      </section>

      {/* Checklist */}
      <section aria-labelledby="checklist" className="grid gap-3">
        <h2 id="checklist" className="font-display text-2xl font-semibold">
          Checklist
        </h2>
        {!wedding ? (
          <p className="text-sm text-base-content/70">
            Ajoutez une cérémonie pour voir les dates de chaque tâche.
          </p>
        ) : null}
        <ul className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
          {tasks.map((t) => {
            const d = due(t.dueOffsetDays);
            const late = !t.done && d !== null && d.getTime() < now;
            return (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <form action={toggleTask.bind(null, id, t.id)}>
                  <button
                    type="submit"
                    role="checkbox"
                    aria-checked={t.done}
                    aria-label={t.label}
                    className={`grid size-6 place-items-center rounded-md border-2 ${t.done ? "border-success bg-success text-success-content" : "border-base-300"}`}
                  >
                    {t.done ? "✓" : ""}
                  </button>
                </form>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${t.done ? "text-base-content/50 line-through" : ""}`}
                  >
                    {t.label}
                  </p>
                  <p
                    className={`text-xs ${late ? "font-semibold text-error" : "text-base-content/60"}`}
                  >
                    {t.dueOffsetDays === 0
                      ? "Jour J"
                      : t.dueOffsetDays < 0
                        ? `J${t.dueOffsetDays}`
                        : `J+${t.dueOffsetDays}`}
                    {d ? ` · ${formatShortDate(d, event.timezone)}` : ""}
                    {late ? " · en retard" : ""}
                  </p>
                </div>
                <form action={deleteTask.bind(null, id, t.id)}>
                  <button
                    type="submit"
                    className="btn btn-ghost btn-xs"
                    aria-label={`Supprimer « ${t.label} »`}
                  >
                    ✕
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        <details className="rounded-box border border-base-300 bg-base-100 p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            + Ajouter une tâche
          </summary>
          <ActionForm
            action={addTask.bind(null, id)}
            submitLabel="Ajouter"
            className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end"
          >
            <label className="grid gap-1 text-sm">
              Tâche
              <input name="label" required maxLength={140} className={input} />
            </label>
            <label className="grid gap-1 text-sm">
              Jours avant (−) / après
              <input
                name="offset"
                type="number"
                defaultValue={-30}
                min={-730}
                max={60}
                className={input}
              />
            </label>
          </ActionForm>
        </details>
      </section>

      {/* Budget */}
      <section aria-labelledby="budget" className="grid gap-3">
        <h2 id="budget" className="font-display text-2xl font-semibold">
          Budget
        </h2>
        {budget.length ? (
          <ul className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
            {budget.map((b) => (
              <li key={b.id} className="px-4 py-3">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">
                      {b.label}
                      {b.vendor ? (
                        <span className="ml-2 text-xs font-normal text-base-content/60">
                          {b.vendor.name}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-sm text-base-content/80">
                      {formatXof(b.spent)} / {formatXof(b.planned)}
                    </span>
                  </summary>
                  <BudgetFields
                    eventId={id}
                    item={b}
                    vendors={vendors}
                    submitLabel="Enregistrer"
                  />
                  <form
                    action={deleteBudgetItem.bind(null, id, b.id)}
                    className="mt-2"
                  >
                    <button
                      type="submit"
                      className="btn btn-ghost btn-xs text-error"
                    >
                      Supprimer la ligne
                    </button>
                  </form>
                </details>
                <progress
                  className={`progress mt-2 w-full ${b.spent > b.planned ? "progress-error" : "progress-secondary"}`}
                  value={Math.min(b.spent, b.planned || b.spent)}
                  max={b.planned || Math.max(b.spent, 1)}
                  aria-label={`Dépensé pour ${b.label}`}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-base-content/70">
            Aucune ligne pour l&apos;instant : salle, traiteur, tenues, musique…
          </p>
        )}
        <details className="rounded-box border border-base-300 bg-base-100 p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            + Ajouter une ligne de budget
          </summary>
          <BudgetFields
            eventId={id}
            item={null}
            vendors={vendors}
            submitLabel="Ajouter"
          />
        </details>
      </section>

      {/* Prestataires */}
      <section aria-labelledby="prestataires" className="grid gap-3">
        <h2 id="prestataires" className="font-display text-2xl font-semibold">
          Prestataires
        </h2>
        {vendors.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {vendors.map((v) => (
              <li
                key={v.id}
                className="rounded-box border border-base-300 bg-base-100 p-4"
              >
                <p className="text-xs font-semibold tracking-wide text-secondary uppercase">
                  {v.kind}
                </p>
                <p className="font-display text-xl font-semibold">{v.name}</p>
                <p className="mt-1 text-sm text-base-content/80">
                  Acompte {formatXof(v.deposit)} · total {formatXof(v.total)}
                </p>
                <p className="text-sm font-semibold">
                  Reste à payer : {formatXof(Math.max(0, v.total - v.deposit))}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {v.phone ? (
                    <>
                      <a
                        href={`tel:${v.phone.replace(/[^+0-9]/g, "")}`}
                        className="btn btn-outline btn-xs rounded-full"
                      >
                        Appeler
                      </a>
                      <a
                        href={waLink(v.phone, `Bonjour ${v.name},`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-xs rounded-full"
                      >
                        WhatsApp
                      </a>
                    </>
                  ) : null}
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold">
                    Modifier
                  </summary>
                  <VendorFields
                    eventId={id}
                    vendor={v}
                    submitLabel="Enregistrer"
                  />
                  <form
                    action={deleteVendor.bind(null, id, v.id)}
                    className="mt-2"
                  >
                    <button
                      type="submit"
                      className="btn btn-ghost btn-xs text-error"
                    >
                      Supprimer
                    </button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        ) : null}
        <details className="rounded-box border border-base-300 bg-base-100 p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            + Ajouter un prestataire
          </summary>
          <VendorFields eventId={id} vendor={null} submitLabel="Ajouter" />
        </details>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-4">
      <p className="text-xs text-base-content/70">{label}</p>
      <p className="font-display mt-1 text-xl font-semibold text-primary">
        {value}
      </p>
    </div>
  );
}

function BudgetFields({
  eventId,
  item,
  vendors,
  submitLabel,
}: {
  eventId: string;
  item: {
    id: string;
    label: string;
    planned: number;
    spent: number;
    vendorId: string | null;
  } | null;
  vendors: { id: string; name: string }[];
  submitLabel: string;
}) {
  return (
    <ActionForm
      action={saveBudgetItem.bind(null, eventId, item?.id ?? null)}
      submitLabel={submitLabel}
      resetOnSuccess={!item}
      className="mt-3 grid gap-3 sm:grid-cols-2"
    >
      <label className="grid gap-1 text-sm sm:col-span-2">
        Poste
        <input
          name="label"
          required
          maxLength={80}
          defaultValue={item?.label}
          placeholder="Traiteur, salle, tenues…"
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Prévu (FCFA)
        <input
          name="planned"
          type="number"
          min={0}
          step={500}
          inputMode="numeric"
          defaultValue={item?.planned ?? ""}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Dépensé (FCFA)
        <input
          name="spent"
          type="number"
          min={0}
          step={500}
          inputMode="numeric"
          defaultValue={item?.spent ?? ""}
          className={input}
        />
      </label>
      {vendors.length ? (
        <label className="grid gap-1 text-sm sm:col-span-2">
          Prestataire (facultatif)
          <select
            name="vendorId"
            defaultValue={item?.vendorId ?? ""}
            className="select select-sm w-full"
          >
            <option value="">Aucun</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </ActionForm>
  );
}

function VendorFields({
  eventId,
  vendor,
  submitLabel,
}: {
  eventId: string;
  vendor: {
    id: string;
    kind: string;
    name: string;
    phone: string | null;
    deposit: number;
    total: number;
  } | null;
  submitLabel: string;
}) {
  return (
    <ActionForm
      action={saveVendor.bind(null, eventId, vendor?.id ?? null)}
      submitLabel={submitLabel}
      resetOnSuccess={!vendor}
      className="mt-3 grid gap-3 sm:grid-cols-2"
    >
      <label className="grid gap-1 text-sm">
        Type
        <select
          name="kind"
          defaultValue={vendor?.kind ?? "Traiteur"}
          className="select select-sm w-full"
        >
          {VENDOR_KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Nom
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={vendor?.name}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Téléphone (facultatif)
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          maxLength={30}
          defaultValue={vendor?.phone ?? ""}
          placeholder="+228 90 12 34 56"
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Acompte versé (FCFA)
        <input
          name="deposit"
          type="number"
          min={0}
          step={500}
          inputMode="numeric"
          defaultValue={vendor?.deposit ?? ""}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Montant total (FCFA)
        <input
          name="total"
          type="number"
          min={0}
          step={500}
          inputMode="numeric"
          defaultValue={vendor?.total ?? ""}
          className={input}
        />
      </label>
    </ActionForm>
  );
}
