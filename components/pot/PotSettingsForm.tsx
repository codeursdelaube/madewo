"use client";

import { useActionState } from "react";
import type { PotState } from "@/app/(app)/evenements/[id]/cagnotte/actions";

export type PotValues = {
  enabled: boolean;
  title: string;
  goalAmount: number | null;
  minAmount: number;
  showNames: boolean;
  showAmounts: boolean;
  thankYouText: string;
};

export function PotSettingsForm({
  action,
  values,
  commissionPct,
}: {
  action: (p: PotState, fd: FormData) => Promise<PotState>;
  values: PotValues;
  commissionPct: number;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-box border border-base-300 bg-base-100 p-5"
    >
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={values.enabled}
          className="toggle toggle-secondary mt-0.5"
        />
        <span>
          <span className="block font-semibold">Activer la cagnotte</span>
          <span className="text-xs text-base-content/70">
            Vos invités pourront participer par mobile money depuis leur
            invitation. Commission Madéwo de {commissionPct} %, affichée avant
            chaque paiement.
          </span>
        </span>
      </label>
      <label className="block">
        <span className="label mb-1 text-sm">Titre</span>
        <input
          name="title"
          defaultValue={values.title}
          className="input w-full"
          required
          maxLength={80}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label mb-1 text-sm">Objectif (facultatif)</span>
          <input
            name="goalAmount"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            defaultValue={values.goalAmount ?? ""}
            className="input w-full"
            placeholder="500 000"
          />
        </label>
        <label className="block">
          <span className="label mb-1 text-sm">Montant minimum</span>
          <input
            name="minAmount"
            type="number"
            inputMode="numeric"
            min={100}
            step={100}
            defaultValue={values.minAmount}
            className="input w-full"
            required
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="showNames"
          defaultChecked={values.showNames}
          className="checkbox checkbox-sm checkbox-secondary"
        />
        Afficher les noms des contributeurs aux invités
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="showAmounts"
          defaultChecked={values.showAmounts}
          className="checkbox checkbox-sm checkbox-secondary"
        />
        Afficher le total collecté et les montants
      </label>
      <label className="block">
        <span className="label mb-1 text-sm">
          Message de remerciement (facultatif)
        </span>
        <textarea
          name="thankYouText"
          defaultValue={values.thankYouText}
          maxLength={300}
          rows={2}
          className="textarea w-full"
          placeholder="Merci du fond du cœur pour votre générosité !"
        />
      </label>
      <p aria-live="polite" className="min-h-5 text-sm">
        {state?.error ? (
          <span className="text-error">{state.error}</span>
        ) : state?.ok ? (
          <span className="text-success">{state.ok}</span>
        ) : null}
      </p>
      <button
        type="submit"
        className="btn btn-primary w-fit rounded-full px-8"
        disabled={pending}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        Enregistrer
      </button>
    </form>
  );
}
