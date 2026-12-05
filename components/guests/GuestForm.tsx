"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import type { GuestFormState } from "@/app/(app)/evenements/[id]/invites/actions";
import { COUNTRY_CODES } from "@/lib/phone";

export type GuestFormValues = {
  name: string;
  phone: string;
  category: string;
  seats: number;
  notes: string;
  subEventIds: string[];
};

export function GuestForm({
  action,
  values,
  subEvents,
  categories,
  backHref,
  submitLabel,
}: {
  action: (prev: GuestFormState, fd: FormData) => Promise<GuestFormState>;
  values: GuestFormValues;
  subEvents: { id: string; name: string }[];
  categories: readonly string[];
  backHref: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const e = state?.fieldErrors ?? {};

  // Après un ajout réussi : formulaire vidé, focus sur le nom pour enchaîner.
  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      nameRef.current?.focus();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid gap-4 rounded-box border border-base-300 bg-base-100 p-5"
    >
      <label className="block">
        <span className="label mb-1 text-sm">Nom (personne ou famille)</span>
        <input
          ref={nameRef}
          name="name"
          defaultValue={values.name}
          className="input w-full"
          placeholder="Famille Mensah, Tante Afi…"
          required
          maxLength={100}
          autoComplete="off"
        />
        {e.name ? (
          <span className="mt-1 block text-xs text-error">{e.name}</span>
        ) : null}
      </label>
      <div>
        <span className="label mb-1 text-sm">Numéro WhatsApp (facultatif)</span>
        <div className="join w-full">
          <select
            name="country"
            className="select join-item w-28"
            defaultValue="+228"
            aria-label="Indicatif"
          >
            {COUNTRY_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} {c.label}
              </option>
            ))}
          </select>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            defaultValue={values.phone}
            className="input join-item w-full"
            placeholder="90 12 34 56"
            aria-label="Numéro"
          />
        </div>
        {e.phone ? (
          <span className="mt-1 block text-xs text-error">{e.phone}</span>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label mb-1 text-sm">Catégorie</span>
          <input
            name="category"
            defaultValue={values.category}
            list="categories"
            className="input w-full"
            maxLength={40}
          />
          <datalist id="categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className="label mb-1 text-sm">Places</span>
          <input
            name="seats"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            defaultValue={values.seats}
            className="input w-full"
            required
          />
          {e.seats ? (
            <span className="mt-1 block text-xs text-error">{e.seats}</span>
          ) : null}
        </label>
      </div>
      <fieldset>
        <legend className="label mb-1 text-sm">Invité(e) à</legend>
        <div className="grid gap-1">
          {subEvents.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="subEventIds"
                value={s.id}
                defaultChecked={values.subEventIds.includes(s.id)}
                className="checkbox checkbox-sm checkbox-secondary"
              />
              {s.name}
            </label>
          ))}
        </div>
        {e.subEventIds ? (
          <span className="mt-1 block text-xs text-error">{e.subEventIds}</span>
        ) : null}
      </fieldset>
      <label className="block">
        <span className="label mb-1 text-sm">Note interne (facultatif)</span>
        <input
          name="notes"
          defaultValue={values.notes}
          className="input w-full"
          maxLength={300}
        />
      </label>

      <p aria-live="polite" className="min-h-5 text-sm">
        {state?.error ? (
          <span className="text-error">{state.error}</span>
        ) : state?.ok ? (
          <span className="text-success">✓ {state.ok}</span>
        ) : null}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="btn btn-primary rounded-full px-8"
          disabled={pending}
        >
          {pending ? (
            <span className="loading loading-spinner loading-sm" />
          ) : null}
          {submitLabel}
        </button>
        <Link href={backHref} className="btn btn-ghost">
          Terminé
        </Link>
      </div>
    </form>
  );
}
