"use client";

import type { ScanOutcome } from "@/lib/scan/types";

const LOOK = {
  ADMITTED: { bg: "bg-[#2E7D5B]", title: "Bienvenue", icon: "✓" },
  ALREADY_FULL: { bg: "bg-[#D97706]", title: "Déjà entré", icon: "!" },
  NOT_ALLOWED: {
    bg: "bg-[#D97706]",
    title: "Pas invité à cette cérémonie",
    icon: "!",
  },
  WRONG_EVENT: { bg: "bg-[#B3261E]", title: "Autre mariage", icon: "✕" },
  INVALID: { bg: "bg-[#B3261E]", title: "QR non valide", icon: "✕" },
} as const;

function time(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(":", " h ");
}

export function ResultScreen({
  outcome,
  offline,
  onClose,
}: {
  outcome: ScanOutcome;
  offline: boolean;
  onClose: () => void;
}) {
  const look = LOOK[outcome.result];
  const g = outcome.guest;
  return (
    <button
      type="button"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center text-white ${look.bg}`}
      aria-live="assertive"
    >
      <span className="grid size-24 place-items-center rounded-full bg-white/20 text-6xl font-bold">
        {look.icon}
      </span>
      <p className="mt-6 text-3xl font-bold">{look.title}</p>
      {g ? (
        <p className="mt-3 font-display text-4xl font-semibold">{g.name}</p>
      ) : null}
      {outcome.result === "ADMITTED" ? (
        <p className="mt-2 text-2xl">
          {outcome.seatsIn} personne{(outcome.seatsIn ?? 0) > 1 ? "s" : ""}
          {g?.category ? ` · ${g.category}` : ""}
        </p>
      ) : null}
      {outcome.result === "ADMITTED" && g?.table ? (
        <p className="mt-3 rounded-full bg-white/20 px-5 py-1 text-2xl font-semibold">
          {g.table}
        </p>
      ) : null}
      {outcome.result === "ALREADY_FULL" ? (
        <p className="mt-2 text-xl">
          {outcome.firstScan
            ? `Entré à ${time(outcome.firstScan.at)} (${outcome.firstScan.by})`
            : "Toutes les places ont été utilisées"}
        </p>
      ) : null}
      {outcome.result === "NOT_ALLOWED" && outcome.allowed?.length ? (
        <p className="mt-2 text-xl">Invité à : {outcome.allowed.join(", ")}</p>
      ) : null}
      {outcome.result === "WRONG_EVENT" ? (
        <p className="mt-2 text-xl">Ce QR concerne un autre événement.</p>
      ) : null}
      {outcome.result === "INVALID" ? (
        <p className="mt-2 text-xl">
          Code inconnu, modifié ou révoqué. Vérifiez par le nom.
        </p>
      ) : null}
      {outcome.conflict ? (
        <p className="mt-4 rounded-full bg-black/25 px-4 py-1 text-sm">
          Signalé : admis sur deux appareils hors ligne
        </p>
      ) : null}
      {offline ? (
        <p className="mt-4 rounded-full bg-black/25 px-4 py-1 text-sm">
          Décision hors ligne — sera synchronisée
        </p>
      ) : null}
      <span className="mt-10 text-sm opacity-80">
        Toucher pour scanner le suivant
      </span>
    </button>
  );
}
