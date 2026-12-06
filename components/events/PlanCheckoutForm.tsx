"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(app)/evenements/actions";
import {
  formatXof,
  PAYMENT_METHODS,
  PLANS,
  type PlanKey,
} from "@/config/plans";
import { COUNTRY_CODES } from "@/lib/phone";

export function PlanCheckoutForm({
  action,
  currentPlan,
  simulated,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  currentPlan: PlanKey | null;
  simulated: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const currentPrice = PLANS.find((p) => p.key === currentPlan)?.price ?? 0;
  // L'offre gratuite n'est proposée qu'à un mariage sans forfait.
  const available = PLANS.filter(
    (p) => p.price > currentPrice || (p.price === 0 && !currentPlan),
  );
  const [plan, setPlan] = useState<PlanKey | undefined>(
    available.find((p) => p.highlighted)?.key ?? available[0]?.key,
  );
  const selected = PLANS.find((p) => p.key === plan);
  const free = selected?.price === 0;

  if (!available.length) {
    return (
      <p className="rounded-box border border-base-300 bg-base-100 p-5">
        Vous avez déjà le forfait le plus complet. Merci !
      </p>
    );
  }

  return (
    <form action={formAction} className="grid gap-5">
      <div
        role="radiogroup"
        aria-label="Forfait"
        className={`grid gap-3 ${available.length > 3 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}
      >
        {available.map((p) => (
          <label
            key={p.key}
            className={`relative cursor-pointer rounded-box border-2 bg-base-100 p-4 ${plan === p.key ? "border-secondary" : "border-base-300"}`}
          >
            <input
              type="radio"
              name="plan"
              value={p.key}
              className="sr-only"
              checked={plan === p.key}
              onChange={() => setPlan(p.key)}
            />
            {p.highlighted ? (
              <span className="badge badge-accent badge-sm absolute -top-2.5 right-3">
                Le plus choisi
              </span>
            ) : null}
            <span className="block font-display text-2xl font-semibold">
              {p.name}
            </span>
            <span className="block text-lg font-semibold text-primary">
              {p.price === 0 ? "Gratuit" : formatXof(p.price - currentPrice)}
            </span>
            {currentPrice ? (
              <span className="block text-xs text-base-content/60">
                différence avec votre forfait
              </span>
            ) : null}
            <ul className="mt-2 space-y-0.5 text-xs text-base-content/75">
              <li>
                {p.guestLimit ? `${p.guestLimit} invités` : "Invités illimités"}
              </li>
              <li>
                {p.aiGenerations
                  ? `${p.aiGenerations} portraits IA`
                  : "Votre photo, sans IA"}
              </li>
              <li>
                {p.potIncluded ? "Cagnotte incluse" : "Cagnotte en option"}
              </li>
            </ul>
          </label>
        ))}
      </div>

      <fieldset
        className="rounded-box border border-base-300 bg-base-100 p-4"
        hidden={free}
        disabled={free}
      >
        <legend className="px-1 text-sm font-semibold">
          Numéro mobile money
        </legend>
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
            autoComplete="tel-national"
            className="input join-item w-full"
            placeholder="90 12 34 56"
            required
            aria-label="Numéro"
          />
        </div>
        <p className="mt-2 text-xs text-base-content/70">
          {PAYMENT_METHODS.join(" · ")}
        </p>
        {state?.fieldErrors?.phone ? (
          <p className="mt-1 text-xs text-error">{state.fieldErrors.phone}</p>
        ) : null}
      </fieldset>

      {simulated && !free ? (
        <p className="alert alert-warning alert-soft text-sm">
          Mode simulation : aucun argent réel n&apos;est débité. Le paiement
          réel sera branché avant le lancement.
        </p>
      ) : null}
      {state?.error ? (
        <p role="alert" className="alert alert-error alert-soft text-sm">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-secondary btn-lg rounded-full"
        disabled={pending || !selected}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        {free
          ? "Activer gratuitement"
          : `Payer ${selected ? formatXof(selected.price - currentPrice) : ""}`}
      </button>
      <p className="text-center text-xs text-base-content/60">
        {free
          ? "Jusqu'à 20 invités. Vous pourrez passer à un forfait supérieur à tout moment."
          : "Le forfait est activé dès la confirmation de l'opérateur, en général en moins d'une minute."}
      </p>
    </form>
  );
}
