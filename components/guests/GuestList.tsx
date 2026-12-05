"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

export type GuestRowData = {
  id: string;
  name: string;
  phone: string | null;
  category: string | null;
  seats: number;
  rsvp: "PENDING" | "YES" | "NO";
  rsvpSeats: number | null;
  invited: boolean;
  link: string;
  waHref: string | null;
};

const RSVP = {
  YES: { label: "Oui", cls: "badge-success" },
  NO: { label: "Non", cls: "badge-error badge-soft" },
  PENDING: { label: "En attente", cls: "badge-ghost" },
} as const;

export function GuestList({
  eventId,
  guests,
  canSend,
  markInvited,
}: {
  eventId: string;
  guests: GuestRowData[];
  canSend: boolean;
  markInvited: (guestId: string) => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<
    "ALL" | "YES" | "NO" | "PENDING" | "NOT_SENT"
  >("ALL");
  const [copied, setCopied] = useState<string | null>(null);
  const dq = useDeferredValue(q);

  const shown = useMemo(() => {
    const needle = dq.trim().toLowerCase();
    return guests.filter((g) => {
      if (
        filter === "NOT_SENT"
          ? g.invited
          : filter !== "ALL" && g.rsvp !== filter
      )
        return false;
      return (
        !needle ||
        g.name.toLowerCase().includes(needle) ||
        (g.phone ?? "").includes(needle) ||
        (g.category ?? "").toLowerCase().includes(needle)
      );
    });
  }, [guests, dq, filter]);

  async function copy(g: GuestRowData) {
    try {
      await navigator.clipboard.writeText(g.link);
      setCopied(g.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      prompt("Copiez le lien :", g.link);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="input w-full">
          <svg
            viewBox="0 0 24 24"
            className="size-4 opacity-60"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un nom, un numéro…"
            aria-label="Rechercher"
          />
        </label>
        <select
          className="select sm:w-48"
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          aria-label="Filtrer"
        >
          <option value="ALL">Tous ({guests.length})</option>
          <option value="YES">Ont dit oui</option>
          <option value="NO">Ont dit non</option>
          <option value="PENDING">Sans réponse</option>
          <option value="NOT_SENT">Pas encore envoyés</option>
        </select>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 text-center text-sm text-base-content/70">
          Aucun invité ne correspond.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
          {shown.map((g) => (
            <li key={g.id} className="flex items-center gap-3 p-3">
              <Link
                href={`/evenements/${eventId}/invites/${g.id}`}
                className="min-w-0 flex-1"
              >
                <p className="truncate font-semibold">{g.name}</p>
                <p className="truncate text-xs text-base-content/70">
                  {[
                    g.category,
                    `${g.rsvp === "YES" && g.rsvpSeats ? g.rsvpSeats : g.seats} place${g.seats > 1 ? "s" : ""}`,
                    g.invited ? "envoyé" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
              <span className={`badge badge-sm ${RSVP[g.rsvp].cls}`}>
                {RSVP[g.rsvp].label}
              </span>
              {canSend ? (
                <div className="flex gap-1">
                  {g.waHref ? (
                    <a
                      href={g.waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`btn btn-sm btn-square ${g.invited ? "btn-ghost" : "btn-success"}`}
                      aria-label={`Envoyer sur WhatsApp à ${g.name}`}
                      onClick={() => void markInvited(g.id)}
                    >
                      <WaIcon />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={() => copy(g)}
                    aria-label={`Copier le lien de ${g.name}`}
                  >
                    {copied === g.id ? "✓" : <LinkIcon />}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WaIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}
