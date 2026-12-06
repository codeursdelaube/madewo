"use client";

import { useState } from "react";

type BatchResult =
  | { ok: true; sent: number; failed: number; remaining: number }
  | { ok: false; error: string };

/** Envoie les invitations automatiquement, par petits lots espacés, avec la progression. */
export function AutoSender({
  action,
  pending,
}: {
  action: () => Promise<BatchResult>;
  pending: number;
}) {
  const [running, setRunning] = useState(false);
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState(0);
  const [left, setLeft] = useState(pending);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setRunning(true);
    setError(null);
    let remaining = left;
    while (remaining > 0) {
      const r = await action().catch(
        () => ({ ok: false, error: "Connexion perdue." }) as BatchResult,
      );
      if (!r.ok) {
        setError(r.error);
        break;
      }
      setSent((n) => n + r.sent);
      setFailed((n) => n + r.failed);
      remaining = r.remaining;
      setLeft(r.remaining);
      if (r.sent === 0) break; // plus rien d'envoyable (échecs répétés)
    }
    setRunning(false);
  }

  return (
    <div className="grid gap-3">
      <button
        type="button"
        onClick={start}
        disabled={running || left === 0}
        className="btn btn-success rounded-full"
      >
        {running ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        {left === 0
          ? "Toutes les invitations sont parties"
          : running
            ? `Envoi en cours… (${sent} envoyée${sent > 1 ? "s" : ""})`
            : `Envoyer automatiquement à ${left} invité${left > 1 ? "s" : ""}`}
      </button>
      {sent || failed ? (
        <p role="status" className="text-center text-sm text-base-content/75">
          {sent} envoyée{sent > 1 ? "s" : ""}
          {failed ? ` · ${failed} échec(s), à renvoyer à la main` : ""}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-center text-sm text-error">
          {error}
        </p>
      ) : null}
      <p className="text-center text-xs text-base-content/60">
        Les messages partent un par un, espacés de quelques secondes, depuis le
        numéro WhatsApp de Madéwo. Gardez cette page ouverte pendant
        l&apos;envoi.
      </p>
    </div>
  );
}
