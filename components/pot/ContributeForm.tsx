"use client";

import { useActionState, useState } from "react";
import type { ContributionState } from "@/app/i/[token]/actions";
import { formatXof } from "@/config/plans";
import { PhoneField } from "./PhoneField";

const PRESETS = [2000, 5000, 10000, 25000];

export function ContributeForm({
  action,
  minAmount,
  commissionRate,
  defaultName,
  simulated,
}: {
  action: (p: ContributionState, fd: FormData) => Promise<ContributionState>;
  minAmount: number;
  commissionRate: number;
  defaultName: string;
  simulated: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const presets = PRESETS.filter((p) => p >= minAmount);
  const [choice, setChoice] = useState<string>(
    String(presets[1] ?? presets[0] ?? "custom"),
  );
  const [custom, setCustom] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const amount =
    choice === "custom"
      ? Number(custom.replace(/\s/g, "")) || 0
      : Number(choice);
  const commission = Math.round(amount * commissionRate);

  return (
    <form action={formAction} className="grid gap-4">
      <div
        role="radiogroup"
        aria-label="Montant"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {presets.map((p) => (
          <label
            key={p}
            className={`btn h-auto rounded-2xl py-3 ${choice === String(p) ? "btn-secondary" : "btn-outline"}`}
          >
            <input
              type="radio"
              name="amount"
              value={p}
              className="sr-only"
              checked={choice === String(p)}
              onChange={() => setChoice(String(p))}
            />
            {formatXof(p)}
          </label>
        ))}
        <label
          className={`btn h-auto rounded-2xl py-3 ${choice === "custom" ? "btn-secondary" : "btn-outline"}`}
        >
          <input
            type="radio"
            name="amount"
            value="custom"
            className="sr-only"
            checked={choice === "custom"}
            onChange={() => setChoice("custom")}
          />
          Autre montant
        </label>
      </div>
      {choice === "custom" ? (
        <label className="block">
          <span className="label mb-1 text-sm">
            Montant (minimum {formatXof(minAmount)})
          </span>
          <input
            name="customAmount"
            type="number"
            inputMode="numeric"
            min={minAmount}
            step={100}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            className="input w-full"
            required
            autoFocus
          />
        </label>
      ) : null}

      {amount >= minAmount ? (
        <div className="rounded-box bg-base-200 p-3 text-sm" aria-live="polite">
          <div className="flex justify-between">
            <span>Vous payez</span>
            <strong>{formatXof(amount)}</strong>
          </div>
          <div className="flex justify-between text-base-content/70">
            <span>
              Commission Madéwo ({Math.round(commissionRate * 100)} %)
            </span>
            <span>− {formatXof(commission)}</span>
          </div>
          <div className="mt-1 flex justify-between border-t border-base-300 pt-1">
            <span>Les mariés reçoivent</span>
            <strong className="text-success">
              {formatXof(amount - commission)}
            </strong>
          </div>
        </div>
      ) : null}

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="anonymous"
          checked={anonymous}
          onChange={(e) => setAnonymous(e.target.checked)}
          className="checkbox checkbox-sm checkbox-secondary"
        />
        Contribuer anonymement
      </label>
      {!anonymous ? (
        <label className="block">
          <span className="label mb-1 text-sm">Nom affiché</span>
          <input
            name="displayName"
            defaultValue={defaultName}
            maxLength={60}
            className="input w-full"
          />
        </label>
      ) : null}
      <label className="block">
        <span className="label mb-1 text-sm">
          Un mot pour les mariés (facultatif)
        </span>
        <textarea
          name="message"
          maxLength={300}
          rows={2}
          className="textarea w-full"
        />
      </label>
      <PhoneField />
      {simulated ? (
        <p className="text-xs text-warning">
          Mode simulation : aucun argent réel n&apos;est débité.
        </p>
      ) : null}
      {state?.error ? (
        <p role="alert" className="text-sm text-error">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        className="btn btn-secondary btn-lg rounded-full"
        disabled={pending || amount < minAmount}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : null}
        Participer {amount >= minAmount ? formatXof(amount) : ""}
      </button>
    </form>
  );
}
