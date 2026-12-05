"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { createEvent, type FormState } from "@/app/(app)/evenements/actions";
import { nowLocalInput, TIMEZONES } from "@/lib/dates";
import {
  SUB_EVENT_KINDS,
  SUB_EVENT_NAMES,
  WEDDING_TYPES,
  type SubEventKind,
  type WeddingType,
} from "@/lib/events";

type Draft = {
  kind: SubEventKind;
  name: string;
  startsAt: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  dressCode: string;
};

const STEPS = ["Le couple", "Le mariage", "Les cérémonies"] as const;

function blank(kind: SubEventKind): Draft {
  return {
    kind,
    name: SUB_EVENT_NAMES[kind],
    startsAt: "",
    venueName: "",
    address: "",
    mapsUrl: "",
    dressCode: "",
  };
}

const noop = () => () => {};

export function CreateEventWizard() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    createEvent,
    undefined,
  );
  const [step, setStep] = useState(0);
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [city, setCity] = useState("");
  const [timezone, setTimezone] = useState<string>("Africa/Lome");
  const [type, setType] = useState<WeddingType>("COMPLET");
  const [subs, setSubs] = useState<Draft[]>(() =>
    WEDDING_TYPES.COMPLET.kinds.map(blank),
  );
  const [localError, setLocalError] = useState("");
  // Calculé uniquement dans le navigateur (heure de l'appareil), jamais au pré-rendu.
  const minDate = useSyncExternalStore(noop, nowLocalInput, () => undefined);

  const errors = state?.fieldErrors ?? {};

  function chooseType(t: WeddingType) {
    setType(t);
    setSubs(WEDDING_TYPES[t].kinds.map(blank));
  }

  function update(i: number, patch: Partial<Draft>) {
    setSubs((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  }

  function next() {
    setLocalError("");
    if (step === 0 && (one.trim().length < 2 || two.trim().length < 2))
      return setLocalError("Indiquez les deux prénoms.");
    if (step === 1 && city.trim().length < 2)
      return setLocalError("Indiquez la ville du mariage.");
    setStep((s) => s + 1);
  }

  const payload = JSON.stringify({
    partnerOneName: one,
    partnerTwoName: two,
    city,
    weddingType: type,
    timezone,
    subEvents: subs,
  });

  return (
    <form
      action={action}
      className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-8"
    >
      <input type="hidden" name="payload" value={payload} />

      <ul className="mb-6 flex gap-2" aria-label="Étapes">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full ${i <= step ? "bg-secondary" : "bg-base-300"}`}
            />
            <p
              className={`mt-1.5 text-xs ${i === step ? "font-semibold text-primary" : "text-base-content/60"}`}
              aria-current={i === step ? "step" : undefined}
            >
              {i + 1}. {label}
            </p>
          </li>
        ))}
      </ul>

      {step === 0 && (
        <fieldset className="fieldset gap-4">
          <legend className="fieldset-legend font-display text-2xl text-primary">
            Qui se marie ?
          </legend>
          <label className="block">
            <span className="label mb-1 text-sm">
              Prénom de la mariée (ou du premier marié)
            </span>
            <input
              className="input w-full"
              value={one}
              onChange={(e) => setOne(e.target.value)}
              autoComplete="off"
              maxLength={60}
              required
              autoFocus
            />
          </label>
          <label className="block">
            <span className="label mb-1 text-sm">
              Prénom du marié (ou de la seconde mariée)
            </span>
            <input
              className="input w-full"
              value={two}
              onChange={(e) => setTwo(e.target.value)}
              autoComplete="off"
              maxLength={60}
              required
            />
          </label>
          {one && two ? (
            <p className="font-script text-4xl text-primary">
              {one} &amp; {two}
            </p>
          ) : null}
        </fieldset>
      )}

      {step === 1 && (
        <fieldset className="fieldset gap-4">
          <legend className="fieldset-legend font-display text-2xl text-primary">
            Où et comment ?
          </legend>
          <label className="block">
            <span className="label mb-1 text-sm">Ville</span>
            <input
              className="input w-full"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lomé"
              maxLength={80}
              required
              autoFocus
            />
          </label>
          <label className="block">
            <span className="label mb-1 text-sm">Pays (fuseau horaire)</span>
            <select
              className="select w-full"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {TIMEZONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div
            role="radiogroup"
            aria-label="Type de mariage"
            className="grid gap-2"
          >
            <span className="label text-sm">Type de mariage</span>
            {(Object.keys(WEDDING_TYPES) as WeddingType[]).map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer items-center gap-3 rounded-box border p-3 ${type === t ? "border-secondary bg-base-200" : "border-base-300"}`}
              >
                <input
                  type="radio"
                  className="radio radio-secondary radio-sm"
                  name="weddingTypeUi"
                  checked={type === t}
                  onChange={() => chooseType(t)}
                />
                <span className="text-sm">{WEDDING_TYPES[t].label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="fieldset gap-4">
          <legend className="fieldset-legend font-display text-2xl text-primary">
            Vos cérémonies
          </legend>
          <p className="text-sm text-base-content/75">
            Chaque invité pourra être convié à toutes ou à une partie seulement.
            Vous pourrez tout modifier ensuite.
          </p>
          {subs.map((s, i) => (
            <div key={i} className="rounded-box border border-base-300 p-4">
              <div className="flex items-center justify-between gap-2">
                <select
                  className="select select-sm w-auto"
                  value={s.kind}
                  onChange={(e) =>
                    update(i, { kind: e.target.value as SubEventKind })
                  }
                  aria-label="Type de cérémonie"
                >
                  {(Object.keys(SUB_EVENT_KINDS) as SubEventKind[]).map((k) => (
                    <option key={k} value={k}>
                      {SUB_EVENT_KINDS[k]}
                    </option>
                  ))}
                </select>
                {subs.length > 1 ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setSubs((l) => l.filter((_, j) => j !== i))}
                  >
                    Retirer
                  </button>
                ) : null}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field
                  label="Nom affiché"
                  error={errors[`subEvents.${i}.name`]}
                >
                  <input
                    className="input input-sm w-full"
                    value={s.name}
                    onChange={(e) => update(i, { name: e.target.value })}
                    maxLength={80}
                    required
                  />
                </Field>
                <Field
                  label="Date et heure"
                  error={errors[`subEvents.${i}.startsAt`]}
                >
                  <input
                    type="datetime-local"
                    className="input input-sm w-full"
                    value={s.startsAt}
                    onChange={(e) => update(i, { startsAt: e.target.value })}
                    min={minDate}
                    required
                  />
                </Field>
                <Field label="Lieu" error={errors[`subEvents.${i}.venueName`]}>
                  <input
                    className="input input-sm w-full"
                    value={s.venueName}
                    onChange={(e) => update(i, { venueName: e.target.value })}
                    placeholder="Maison familiale, Paroisse…"
                    maxLength={120}
                    required
                  />
                </Field>
                <Field label="Adresse" error={errors[`subEvents.${i}.address`]}>
                  <input
                    className="input input-sm w-full"
                    value={s.address}
                    onChange={(e) => update(i, { address: e.target.value })}
                    placeholder="Quartier, repère"
                    maxLength={200}
                    required
                  />
                </Field>
                <Field
                  label="Lien Google Maps (facultatif)"
                  error={errors[`subEvents.${i}.mapsUrl`]}
                >
                  <input
                    type="url"
                    inputMode="url"
                    className="input input-sm w-full"
                    value={s.mapsUrl}
                    onChange={(e) => update(i, { mapsUrl: e.target.value })}
                    maxLength={500}
                  />
                </Field>
                <Field label="Code vestimentaire (facultatif)">
                  <input
                    className="input input-sm w-full"
                    value={s.dressCode}
                    onChange={(e) => update(i, { dressCode: e.target.value })}
                    placeholder="Pagne bordeaux et or"
                    maxLength={120}
                  />
                </Field>
              </div>
            </div>
          ))}
          {subs.length < 8 ? (
            <button
              type="button"
              className="btn btn-outline btn-sm rounded-full"
              onClick={() => setSubs((l) => [...l, blank("OTHER")])}
            >
              + Ajouter une cérémonie
            </button>
          ) : null}
        </fieldset>
      )}

      {localError || state?.error ? (
        <p role="alert" className="alert alert-error alert-soft mt-4 text-sm">
          {localError || state?.error}
        </p>
      ) : null}

      <div className="mt-6 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setStep((s) => s - 1)}
          >
            Retour
          </button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary rounded-full px-8"
            onClick={next}
          >
            Continuer
          </button>
        ) : (
          <button
            type="submit"
            className="btn btn-secondary rounded-full px-8"
            disabled={pending}
          >
            {pending ? (
              <span className="loading loading-spinner loading-sm" />
            ) : null}
            Créer mon mariage
          </button>
        )}
      </div>
    </form>
  );
}

function Field({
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
      <span className="label mb-1 text-xs">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-error">{error}</span>
      ) : null}
    </label>
  );
}
