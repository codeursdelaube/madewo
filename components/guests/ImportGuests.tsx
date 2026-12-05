"use client";

import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";
import type { ImportState } from "@/app/(app)/evenements/[id]/invites/actions";
import { COUNTRY_CODES } from "@/lib/phone";

type ContactsManager = {
  select: (
    props: string[],
    opts: { multiple: boolean },
  ) => Promise<{ name?: string[]; tel?: string[] }[]>;
};

const noop = () => () => {};
function getContacts() {
  const c = (navigator as Navigator & { contacts?: ContactsManager }).contacts;
  return c && "select" in c ? c : undefined;
}

export function ImportGuests({
  action,
  backHref,
}: {
  action: (prev: ImportState, fd: FormData) => Promise<ImportState>;
  backHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [text, setText] = useState("");
  // API Contact Picker (Chrome Android) : détectée après hydratation pour éviter un écart SSR.
  const contactsSupported = useSyncExternalStore(
    noop,
    () => Boolean(getContacts()),
    () => false,
  );

  async function pickContacts() {
    const contacts = getContacts();
    if (!contacts) return;
    try {
      const picked = await contacts.select(["name", "tel"], { multiple: true });
      const lines = picked
        .filter((c) => c.name?.[0])
        .map((c) => `${c.name![0].replace(/;/g, " ")};${c.tel?.[0] ?? ""}`);
      if (lines.length)
        setText((t) => [t.trim() || "nom;téléphone", ...lines].join("\n"));
    } catch {
      /* annulé par l'utilisateur */
    }
  }

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-box border border-base-300 bg-base-100 p-5"
    >
      {contactsSupported ? (
        <button
          type="button"
          className="btn btn-outline rounded-full"
          onClick={pickContacts}
        >
          Choisir dans mes contacts
        </button>
      ) : null}
      <label className="block">
        <span className="label mb-1 text-sm">
          Coller une liste (une personne par ligne : nom ; téléphone ; catégorie
          ; places)
        </span>
        <textarea
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          className="textarea w-full font-mono text-xs"
          placeholder={
            "nom;téléphone;catégorie;places\nFamille Mensah;90 12 34 56;Famille mariée;4\nKossi Agbeko;+229 97 00 00 00;Amis;1"
          }
        />
      </label>
      <label className="block">
        <span className="label mb-1 text-sm">
          …ou un fichier CSV (export Excel / Google Sheets)
        </span>
        <input
          type="file"
          name="file"
          accept=".csv,text/csv,text/plain"
          className="file-input w-full"
        />
      </label>
      <label className="block">
        <span className="label mb-1 text-sm">
          Indicatif par défaut (numéros sans +)
        </span>
        <select name="country" className="select w-full" defaultValue="+228">
          {COUNTRY_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.label}
            </option>
          ))}
        </select>
      </label>

      {state?.error ? (
        <p role="alert" className="alert alert-error alert-soft text-sm">
          {state.error}
        </p>
      ) : null}
      {state?.added !== undefined ? (
        <div
          role="status"
          className="alert alert-success alert-soft block text-sm"
        >
          <p className="font-semibold">{state.added} invité(s) ajouté(s).</p>
          {state.duplicates ? (
            <p>{state.duplicates} doublon(s) ignoré(s) (même numéro).</p>
          ) : null}
          {state.overLimit ? (
            <p>
              {state.overLimit} non ajouté(s) : limite de votre forfait
              atteinte.
            </p>
          ) : null}
          {state.invalid?.length ? (
            <ul className="mt-1 list-disc pl-5">
              {state.invalid.map((i) => (
                <li key={i.line}>
                  Ligne {i.line} : {i.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="btn btn-primary rounded-full px-8"
          disabled={pending}
        >
          {pending ? (
            <span className="loading loading-spinner loading-sm" />
          ) : null}
          Importer
        </button>
        <Link href={backHref} className="btn btn-ghost">
          Retour à la liste
        </Link>
      </div>
    </form>
  );
}
