"use client";

import { useRef } from "react";
import { GUEST_LOCALES } from "@/lib/i18n/guest";

/** Choix de la langue des invitations : enregistré dès qu'on change la valeur. */
export function InvitationLanguage({
  action,
  value,
}: {
  action: (formData: FormData) => Promise<void>;
  value: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      action={action}
      className="flex flex-wrap items-center gap-2 rounded-box border border-base-300 bg-base-100 px-4 py-3"
    >
      <label htmlFor="invitation-locale" className="text-sm font-semibold">
        Langue des invitations
      </label>
      <select
        id="invitation-locale"
        name="locale"
        defaultValue={value}
        className="select select-sm w-auto"
        onChange={() => form.current?.requestSubmit()}
      >
        {GUEST_LOCALES.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </select>
      <span className="text-xs text-base-content/70">
        Page de l&apos;invité, message WhatsApp et calendrier.
      </span>
    </form>
  );
}
