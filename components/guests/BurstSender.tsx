"use client";

import Link from "next/link";
import { useState } from "react";

type Item = { id: string; name: string; phone: string; waHref: string };

/**
 * Mode rafale : un invité à la fois, un gros bouton. WhatsApp s'ouvre avec le message prêt ;
 * l'organisateur appuie sur « Envoyer » puis revient : l'invité suivant est déjà affiché.
 */
export function BurstSender({
  items,
  backHref,
  markInvited,
}: {
  items: Item[];
  backHref: string;
  markInvited: (id: string) => Promise<void>;
}) {
  const [index, setIndex] = useState(0);
  const [sent, setSent] = useState(0);
  const current = items[index];

  if (!current) {
    return (
      <div className="rounded-box border-2 border-success bg-base-100 p-8 text-center">
        <p className="font-display text-3xl font-semibold text-success">
          C&apos;est envoyé !
        </p>
        <p className="mt-2 text-base-content/80">
          {sent} invitation(s) envoyée(s) dans cette session.
        </p>
        <Link href={backHref} className="btn btn-primary mt-6 rounded-full">
          Retour à la liste
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-box border border-base-300 bg-base-100 p-6 text-center">
      <progress
        className="progress progress-success w-full"
        value={index}
        max={items.length}
        aria-label="Progression"
      />
      <p className="mt-2 text-xs text-base-content/70">
        {index + 1} / {items.length}
      </p>
      <p className="mt-6 text-sm text-base-content/70">Prochain invité</p>
      <p className="font-display text-3xl font-semibold">{current.name}</p>
      <p className="text-sm text-base-content/70">{current.phone}</p>
      <a
        href={current.waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-success btn-lg mt-6 w-full rounded-full"
        onClick={() => {
          void markInvited(current.id);
          setSent((n) => n + 1);
          // Laisse WhatsApp s'ouvrir avant d'afficher le suivant.
          setTimeout(() => setIndex((i) => i + 1), 400);
        }}
      >
        Envoyer sur WhatsApp
      </a>
      <button
        type="button"
        className="btn btn-ghost btn-sm mt-3"
        onClick={() => setIndex((i) => i + 1)}
      >
        Passer cet invité
      </button>
      <p className="mt-4 text-xs text-base-content/60">
        WhatsApp s&apos;ouvre avec le message prêt : appuyez sur Envoyer, puis
        revenez ici.
      </p>
    </div>
  );
}
