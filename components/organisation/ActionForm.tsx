"use client";

import { useActionState, useEffect, useRef } from "react";
import type { OrgState } from "@/app/(app)/evenements/[id]/organisation/actions";

/**
 * Formulaire branché sur une Server Action : affiche l'erreur, se vide après succès
 * (ou se referme s'il est dans un <details>).
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  className = "grid gap-3",
  resetOnSuccess = true,
}: {
  action: (prev: OrgState, fd: FormData) => Promise<OrgState>;
  children: React.ReactNode;
  submitLabel: string;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.ok) return;
    if (resetOnSuccess) ref.current?.reset();
    ref.current?.closest("details")?.removeAttribute("open");
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error ? (
        <p role="alert" className="text-sm text-error">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        className="btn btn-primary btn-sm rounded-full"
        disabled={pending}
      >
        {pending ? (
          <span className="loading loading-spinner loading-xs" />
        ) : null}
        {submitLabel}
      </button>
    </form>
  );
}
