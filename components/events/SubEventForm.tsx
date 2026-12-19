"use client";

import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";
import { nowLocalInput } from "@/lib/dates";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import type { FormState } from "@/app/(app)/evenements/actions";
import { SUB_EVENT_KINDS, type SubEventKind } from "@/lib/events";

export type SubEventValues = {
  kind: string;
  name: string;
  startsAt: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  dressCode: string;
};

const noop = () => () => {};

export function SubEventForm({
  action,
  values,
  backHref,
  onDelete,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  values: SubEventValues;
  backHref: string;
  onDelete?: () => Promise<void>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const e = state?.fieldErrors ?? {};
  // Date passée refusée, sauf si c'est la date déjà enregistrée.
  // Calculé seulement côté navigateur (fuseau de l'appareil) pour éviter un écart d'hydratation.
  const minDate = useSyncExternalStore(
    noop,
    () => {
      const now = nowLocalInput();
      return values.startsAt && values.startsAt < now ? values.startsAt : now;
    },
    () => undefined,
  );
  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-5">
      <form action={formAction} className="grid gap-3 sm:grid-cols-2">
        <L label="Type" error={e.kind}>
          <select
            name="kind"
            defaultValue={values.kind}
            className="select w-full"
          >
            {(Object.keys(SUB_EVENT_KINDS) as SubEventKind[]).map((k) => (
              <option key={k} value={k}>
                {SUB_EVENT_KINDS[k]}
              </option>
            ))}
          </select>
        </L>
        <L label="Nom affiché" error={e.name}>
          <input
            name="name"
            defaultValue={values.name}
            className="input w-full"
            required
            maxLength={80}
          />
        </L>
        <L label="Date et heure" error={e.startsAt}>
          <DateTimePicker
            name="startsAt"
            defaultValue={values.startsAt}
            min={minDate}
            required
          />
        </L>
        <L label="Lieu" error={e.venueName}>
          <input
            name="venueName"
            defaultValue={values.venueName}
            className="input w-full"
            required
            maxLength={120}
          />
        </L>
        <L label="Adresse" error={e.address}>
          <input
            name="address"
            defaultValue={values.address}
            className="input w-full"
            required
            maxLength={200}
          />
        </L>
        <L label="Lien Google Maps (facultatif)" error={e.mapsUrl}>
          <input
            type="url"
            name="mapsUrl"
            defaultValue={values.mapsUrl}
            className="input w-full"
            maxLength={500}
          />
        </L>
        <L label="Code vestimentaire (facultatif)" error={e.dressCode}>
          <input
            name="dressCode"
            defaultValue={values.dressCode}
            className="input w-full"
            maxLength={120}
          />
        </L>
        {state?.error ? (
          <p
            role="alert"
            className="alert alert-error alert-soft text-sm sm:col-span-2"
          >
            {state.error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            className="btn btn-primary rounded-full px-8"
            disabled={pending}
          >
            {pending ? (
              <span className="loading loading-spinner loading-sm" />
            ) : null}
            Enregistrer
          </button>
          <Link href={backHref} className="btn btn-ghost">
            Annuler
          </Link>
        </div>
      </form>
      {onDelete ? (
        <form action={onDelete} className="mt-4 border-t border-base-300 pt-4">
          <button type="submit" className="btn btn-ghost btn-sm text-error">
            Supprimer cette cérémonie
          </button>
        </form>
      ) : null}
    </div>
  );
}

function L({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label mb-1 text-sm">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-error">{error}</span>
      ) : null}
    </label>
  );
}
