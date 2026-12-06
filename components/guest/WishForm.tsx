"use client";

import { useActionState, useEffect, useRef } from "react";
import type { WishState } from "@/app/i/[token]/actions";

export function WishForm({
  action,
  labels,
}: {
  action: (prev: WishState, fd: FormData) => Promise<WishState>;
  labels: { placeholder: string; send: string; sent: string };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className="grid gap-3">
      <textarea
        name="text"
        required
        minLength={3}
        maxLength={280}
        rows={3}
        placeholder={labels.placeholder}
        aria-label={labels.placeholder}
        className="textarea w-full"
      />
      {state?.error ? (
        <p role="alert" className="text-sm text-error">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p role="status" className="text-sm text-success">
          {labels.sent}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="btn btn-secondary rounded-full"
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        {labels.send}
      </button>
    </form>
  );
}
