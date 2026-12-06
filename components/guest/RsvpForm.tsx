"use client";

import { useActionState, useState } from "react";
import type { RsvpState } from "@/app/i/[token]/actions";

export function RsvpForm({
  action,
  maxSeats,
  current,
  closed,
  labels: t,
}: {
  action: (prev: RsvpState, fd: FormData) => Promise<RsvpState>;
  maxSeats: number;
  current: {
    rsvp: "PENDING" | "YES" | "NO";
    seats: number | null;
    message: string | null;
  };
  closed: boolean;
  /** Textes déjà traduits (langue choisie par les mariés). */
  labels: {
    confirmed: string;
    declined: string;
    change: string;
    closed: string;
    group: string;
    yes: string;
    no: string;
    seats: string;
    people: string;
    message: string;
    send: string;
  };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [answer, setAnswer] = useState<"YES" | "NO" | null>(
    current.rsvp === "PENDING" ? null : current.rsvp,
  );
  const [editing, setEditing] = useState(current.rsvp === "PENDING");
  // Réponse enregistrée → on revient au résumé (mise à jour pendant le rendu, motif React).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setEditing(false);
  }

  if (!editing && !state?.error) {
    return (
      <div className="text-center">
        <p className="font-display text-2xl font-semibold">
          {current.rsvp === "YES" ? t.confirmed : t.declined}
        </p>
        {current.rsvp === "YES" && current.seats ? (
          <p className="mt-1 text-sm text-base-content/75">{t.people}</p>
        ) : null}
        {!closed ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm mt-3"
            onClick={() => setEditing(true)}
          >
            {t.change}
          </button>
        ) : null}
      </div>
    );
  }

  if (closed)
    return (
      <p className="text-center text-sm text-base-content/75">{t.closed}</p>
    );

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="answer" value={answer ?? ""} />
      <div
        className="grid grid-cols-2 gap-3"
        role="radiogroup"
        aria-label={t.group}
      >
        <button
          type="button"
          role="radio"
          aria-checked={answer === "YES"}
          onClick={() => setAnswer("YES")}
          className={`btn h-auto rounded-2xl py-4 ${answer === "YES" ? "btn-success" : "btn-outline"}`}
        >
          {t.yes}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={answer === "NO"}
          onClick={() => setAnswer("NO")}
          className={`btn h-auto rounded-2xl py-4 ${answer === "NO" ? "btn-error" : "btn-outline"}`}
        >
          {t.no}
        </button>
      </div>
      {answer === "YES" && maxSeats > 1 ? (
        <label className="block">
          <span className="label mb-1 text-sm">{t.seats}</span>
          <select
            name="seats"
            defaultValue={current.seats ?? maxSeats}
            className="select w-full"
          >
            {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="seats" value="1" />
      )}
      <label className="block">
        <span className="label mb-1 text-sm">{t.message}</span>
        <textarea
          name="message"
          defaultValue={current.message ?? ""}
          maxLength={500}
          rows={2}
          className="textarea w-full"
        />
      </label>
      {state?.error ? (
        <p role="alert" className="text-sm text-error">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        className="btn btn-secondary btn-lg rounded-full"
        disabled={!answer || pending}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        {t.send}
      </button>
    </form>
  );
}
