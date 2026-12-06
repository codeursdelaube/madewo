"use client";

import { useRef } from "react";

/** Liste des tables : le choix est enregistré immédiatement. */
export function SeatSelect({
  action,
  value,
  tables,
  label,
}: {
  action: (formData: FormData) => Promise<void>;
  value: string | null;
  tables: { id: string; name: string; free: number }[];
  label: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action}>
      <select
        name="tableId"
        aria-label={label}
        defaultValue={value ?? ""}
        className="select select-sm w-40"
        onChange={() => form.current?.requestSubmit()}
      >
        <option value="">Sans table</option>
        {tables.map((t) => (
          <option
            key={t.id}
            value={t.id}
            disabled={t.free <= 0 && t.id !== value}
          >
            {t.name}{" "}
            {t.id === value ? "" : `(${t.free} libre${t.free > 1 ? "s" : ""})`}
          </option>
        ))}
      </select>
    </form>
  );
}
