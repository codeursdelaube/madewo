"use client";

import { useActionState, useState } from "react";
import type { InviteState } from "@/app/(app)/evenements/[id]/jour-j/actions";
import { waLink } from "@/lib/whatsapp";

export function AgentInviteForm({
  action,
  subEvents,
}: {
  action: (p: InviteState, fd: FormData) => Promise<InviteState>;
  subEvents: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [copied, setCopied] = useState(false);
  return (
    <form action={formAction} className="grid gap-3">
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm">
          Cérémonies confiées à l&apos;agent
        </legend>
        {subEvents.map((s) => (
          <label key={s.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="subEventIds"
              value={s.id}
              defaultChecked
              className="checkbox checkbox-sm checkbox-secondary"
            />
            {s.name}
          </label>
        ))}
      </fieldset>
      <button
        type="submit"
        className="btn btn-outline btn-sm w-fit rounded-full"
        disabled={pending}
      >
        Créer un lien d&apos;agent
      </button>
      {state?.error ? (
        <p className="text-sm text-error">{state.error}</p>
      ) : null}
      {state?.link ? (
        <div className="rounded-box bg-base-200 p-3 text-sm">
          <p className="break-all">{state.link}</p>
          <div className="mt-2 flex gap-2">
            <a
              className="btn btn-success btn-xs"
              target="_blank"
              rel="noopener noreferrer"
              href={waLink(
                "",
                `Bonjour ! Voici ton accès agent d'accueil pour notre mariage (valable 14 jours) :\n${state.link}`,
              )}
            >
              Partager sur WhatsApp
            </a>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={async () => {
                await navigator.clipboard
                  .writeText(state.link!)
                  .catch(() => {});
                setCopied(true);
              }}
            >
              {copied ? "Copié ✓" : "Copier"}
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
