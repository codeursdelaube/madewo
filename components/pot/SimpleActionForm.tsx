"use client";

import { useActionState } from "react";
import { PhoneField } from "./PhoneField";

type State = { error?: string; ok?: string } | undefined;

/** Formulaire « numéro mobile money + bouton » (option payante, versement…). */
export function SimpleActionForm({
  action,
  submitLabel,
  phoneLabel,
  note,
}: {
  action: (p: State, fd: FormData) => Promise<State>;
  submitLabel: string;
  phoneLabel?: string;
  note?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="grid gap-3">
      <PhoneField label={phoneLabel} />
      {note ? <p className="text-xs text-base-content/70">{note}</p> : null}
      {state?.error ? (
        <p className="text-sm text-error">{state.error}</p>
      ) : state?.ok ? (
        <p className="text-sm text-success">{state.ok}</p>
      ) : null}
      <button
        type="submit"
        className="btn btn-secondary w-fit rounded-full px-6"
        disabled={pending}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        {submitLabel}
      </button>
    </form>
  );
}
