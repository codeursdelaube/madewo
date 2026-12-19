"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  choosePortrait,
  removePortrait,
  saveCardDesign,
  setCardPublished,
} from "@/app/(app)/evenements/[id]/carte/actions";
import { downscaleImage } from "@/lib/image-resize";
import {
  CARD_FORMATS,
  CARD_TEMPLATES,
  type CardFormat,
  type CardTexts,
} from "@/lib/cards/templates";
import { BROWSER_FONTS, CardArtwork } from "./CardArtwork";
import { ScaledCard } from "./ScaledCard";

type Variant = { id: string; url: string | null };
type Mode = "COUPLE" | "SEPARATE" | "NO_AI";

export function CardStudio(props: {
  eventId: string;
  initial: {
    cardId: string | null;
    templateKey: string;
    texts: CardTexts;
    portrait: string | null;
    published: boolean;
  };
  premiumAllowed: boolean;
  aiQuota: number;
  active: boolean;
  cultures: { key: string; label: string; region: string }[];
  history: Variant[];
}) {
  const { eventId } = props;
  const [cardId, setCardId] = useState(props.initial.cardId);
  const [templateKey, setTemplateKey] = useState(props.initial.templateKey);
  const [texts, setTexts] = useState<CardTexts>(props.initial.texts);
  const [portrait, setPortrait] = useState<string | null>(
    props.initial.portrait,
  );
  const [published, setPublished] = useState(props.initial.published);
  const [mode, setMode] = useState<Mode>("COUPLE");
  const [culture, setCulture] = useState(props.cultures[0]?.key ?? "");
  const [variantsCount, setVariantsCount] = useState(2);
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<(File | null)[]>([null, null]);
  const [variants, setVariants] = useState<Variant[]>(props.history);
  const [quota, setQuota] = useState(props.aiQuota);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    tone: "error" | "ok";
    text: string;
  } | null>(null);
  const [dirty, setDirty] = useState(!props.initial.cardId);
  const [, startTransition] = useTransition();
  const template =
    CARD_TEMPLATES.find((t) => t.key === templateKey) ?? CARD_TEMPLATES[0];

  function edit(patch: Partial<CardTexts>) {
    setTexts((t) => ({ ...t, ...patch }));
    setDirty(true);
  }

  async function ensureSaved(): Promise<string | null> {
    if (cardId && !dirty) return cardId;
    const res = await saveCardDesign(eventId, cardId, { templateKey, texts });
    if (res.error || !res.cardId) {
      setMessage({
        tone: "error",
        text: res.error ?? "Enregistrement impossible.",
      });
      return null;
    }
    setCardId(res.cardId);
    setDirty(false);
    return res.cardId;
  }

  async function save() {
    setBusy("save");
    const id = await ensureSaved();
    if (id) setMessage({ tone: "ok", text: "Carte enregistrée." });
    setBusy(null);
  }

  async function generate() {
    setMessage(null);
    if (!consent)
      return setMessage({
        tone: "error",
        text: "Cochez la case de consentement.",
      });
    const needed = mode === "SEPARATE" ? 2 : 1;
    if (files.filter(Boolean).length < needed)
      return setMessage({
        tone: "error",
        text:
          needed === 2 ? "Ajoutez une photo de chacun." : "Ajoutez une photo.",
      });
    setBusy("generate");
    try {
      const id = await ensureSaved();
      if (!id) return;
      const fd = new FormData();
      fd.set("eventId", eventId);
      fd.set("cardId", id);
      fd.set("mode", mode);
      fd.set("culture", culture);
      fd.set("variants", String(variantsCount));
      fd.set("consent", "on");
      const prepared = await Promise.all(
        files.map((f) => (f ? downscaleImage(f) : null)),
      );
      prepared.forEach((f, i) => f && fd.set(`photo${i + 1}`, f));
      const res = await fetch("/api/ai/generate", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        variants?: Variant[];
        remaining?: number;
        portrait?: string;
      };
      if (!res.ok)
        return setMessage({
          tone: "error",
          text: data.error ?? "Erreur inattendue.",
        });
      if (data.portrait) {
        setPortrait(data.portrait);
        setMessage({ tone: "ok", text: "Photo ajoutée à la carte." });
      } else {
        setVariants((v) => [...(data.variants ?? []), ...v].slice(0, 12));
        if (typeof data.remaining === "number") setQuota(data.remaining);
        setMessage({
          tone: "ok",
          text: "Choisissez votre portrait préféré ci-dessous.",
        });
      }
    } catch {
      setMessage({ tone: "error", text: "Réseau indisponible. Réessayez." });
    } finally {
      setBusy(null);
    }
  }

  function pick(v: Variant) {
    if (!cardId) return;
    startTransition(async () => {
      const r = await choosePortrait(eventId, cardId, v.id);
      if (r.error) setMessage({ tone: "error", text: r.error });
      else setPortrait(v.url);
    });
  }

  async function exportAs(format: CardFormat) {
    setBusy(format);
    const id = await ensureSaved();
    setBusy(null);
    if (!id) return;
    // Téléchargement via un lien temporaire (fichier renvoyé en pièce jointe).
    const a = document.createElement("a");
    a.href = `/api/cards/${id}/render?format=${format}`;
    a.download = "";
    a.click();
  }

  async function togglePublish() {
    const id = await ensureSaved();
    if (!id) return;
    await setCardPublished(eventId, id, !published);
    setPublished(!published);
    setMessage({
      tone: "ok",
      text: !published
        ? "Carte publiée : vos invités la verront en ouvrant leur lien."
        : "Carte retirée des pages invités.",
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-80 min-w-0 lg:sticky lg:top-20 lg:self-start">
        <ScaledCard format="story" className="rounded-2xl shadow-2xl">
          <CardArtwork
            template={template}
            texts={texts}
            portrait={portrait}
            format="story"
            fonts={BROWSER_FONTS}
          />
        </ScaledCard>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm rounded-full"
            onClick={save}
            disabled={busy !== null}
          >
            {busy === "save" ? (
              <span className="loading loading-spinner loading-xs" />
            ) : null}
            {dirty ? "Enregistrer" : "Enregistrée ✓"}
          </button>
          <button
            type="button"
            className={`btn btn-sm rounded-full ${published ? "btn-success" : "btn-outline"}`}
            onClick={togglePublish}
            disabled={busy !== null}
          >
            {published
              ? "Publiée sur les invitations"
              : "Publier sur les invitations"}
          </button>
        </div>
        {message ? (
          <p
            role="status"
            className={`mt-2 text-sm ${message.tone === "error" ? "text-error" : "text-success"}`}
          >
            {message.text}
          </p>
        ) : null}
      </div>

      <div className="grid gap-6">
        <section
          aria-labelledby="modele"
          className="rounded-box border border-base-300 bg-base-100 p-4"
        >
          <h2 id="modele" className="font-display text-xl font-semibold">
            1. Modèle
          </h2>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4">
            {CARD_TEMPLATES.map((t) => {
              const locked = t.premium && !props.premiumAllowed;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    if (locked)
                      return setMessage({
                        tone: "error",
                        text: "Modèle réservé au forfait Premium.",
                      });
                    setTemplateKey(t.key);
                    setDirty(true);
                  }}
                  className={`relative overflow-hidden rounded-lg border-2 text-left ${t.key === templateKey ? "border-secondary" : "border-transparent"} ${locked ? "opacity-60" : ""}`}
                  aria-pressed={t.key === templateKey}
                  aria-label={`${t.name}${t.premium ? " (Premium)" : ""}`}
                >
                  <ScaledCard format="story">
                    <CardArtwork
                      template={t}
                      texts={texts}
                      portrait={portrait}
                      format="story"
                      fonts={BROWSER_FONTS}
                    />
                  </ScaledCard>
                  {t.premium ? (
                    <span className="badge badge-accent badge-xs absolute top-1 right-1">
                      Premium
                    </span>
                  ) : null}
                  <span className="block truncate p-1 text-[11px]">
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="textes"
          className="rounded-box border border-base-300 bg-base-100 p-4"
        >
          <h2 id="textes" className="font-display text-xl font-semibold">
            2. Textes
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["one", "Premier prénom", 40],
                ["two", "Second prénom", 40],
                ["heading", "Phrase d'en-tête", 80],
                ["date", "Date", 60],
                ["time", "Heure / ville", 60],
                ["venue", "Lieu", 90],
              ] as const
            ).map(([k, label, max]) => (
              <label key={k} className="block">
                <span className="label mb-1 text-xs">{label}</span>
                <input
                  className="input input-sm w-full"
                  value={texts[k]}
                  maxLength={max}
                  onChange={(e) => edit({ [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="block sm:col-span-2">
              <span className="label mb-1 text-xs">
                Phrase d&apos;invitation
              </span>
              <input
                className="input input-sm w-full"
                value={texts.invite}
                maxLength={120}
                onChange={(e) => edit({ invite: e.target.value })}
              />
            </label>
          </div>
        </section>

        <section
          aria-labelledby="photo"
          className="rounded-box border border-base-300 bg-base-100 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="photo" className="font-display text-xl font-semibold">
              3. Photo
            </h2>
            <span className="badge badge-ghost">
              {quota} portrait(s) IA restant(s)
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Mode photo"
            className="mt-3 grid gap-2 sm:grid-cols-3"
          >
            {(
              [
                [
                  "COUPLE",
                  "A · Photo du couple",
                  "L'IA vous habille en tenue traditionnelle",
                ],
                [
                  "SEPARATE",
                  "B · Deux photos séparées",
                  "L'IA vous réunit sur un portrait",
                ],
                ["NO_AI", "C · Sans IA", "Votre photo telle quelle"],
              ] as const
            ).map(([m, title, desc]) => (
              <label
                key={m}
                className={`cursor-pointer rounded-box border-2 p-3 text-sm ${mode === m ? "border-secondary" : "border-base-300"}`}
              >
                <input
                  type="radio"
                  name="mode"
                  className="sr-only"
                  checked={mode === m}
                  onChange={() => setMode(m)}
                />
                <span className="block font-semibold">{title}</span>
                <span className="text-xs text-base-content/70">{desc}</span>
              </label>
            ))}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(mode === "SEPARATE" ? [0, 1] : [0]).map((i) => (
              <PhotoDropzone
                key={i}
                label={
                  mode === "SEPARATE"
                    ? i === 0
                      ? "Photo de la mariée"
                      : "Photo du marié"
                    : mode === "COUPLE"
                      ? "Photo du couple"
                      : "Votre photo"
                }
                file={files[i] ?? null}
                onChange={(file) =>
                  setFiles((f) => f.map((x, j) => (j === i ? file : x)))
                }
              />
            ))}
            {mode !== "NO_AI" ? (
              <>
                <label className="block">
                  <span className="label mb-1 text-xs">Culture / tenue</span>
                  <select
                    className="select select-sm w-full"
                    value={culture}
                    onChange={(e) => setCulture(e.target.value)}
                  >
                    {props.cultures.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label} — {c.region}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="label mb-1 text-xs">
                    Nombre de variantes
                  </span>
                  <select
                    className="select select-sm w-full"
                    value={variantsCount}
                    onChange={(e) => setVariantsCount(Number(e.target.value))}
                  >
                    {[2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} variantes ({n} portraits du quota)
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : null}
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="checkbox checkbox-sm checkbox-secondary mt-0.5"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Je confirme que les personnes photographiées ont donné leur accord
              pour l&apos;utilisation de leur photo
              {mode !== "NO_AI" ? " et sa transformation par IA" : ""}.
            </span>
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-secondary rounded-full"
              onClick={generate}
              disabled={busy !== null || (!props.active && mode !== "NO_AI")}
            >
              {busy === "generate" ? (
                <span className="loading loading-spinner loading-sm" />
              ) : null}
              {mode === "NO_AI"
                ? "Utiliser cette photo"
                : busy === "generate"
                  ? "Création en cours (≈ 30 s)…"
                  : "Créer les portraits"}
            </button>
            {portrait && cardId ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  startTransition(async () => {
                    await removePortrait(eventId, cardId);
                    setPortrait(null);
                  })
                }
              >
                Retirer la photo
              </button>
            ) : null}
          </div>
          {!props.active && mode !== "NO_AI" ? (
            <p className="mt-2 text-xs text-base-content/70">
              Les portraits IA s&apos;activent avec le forfait.
            </p>
          ) : null}

          {variants.length ? (
            <div className="mt-4">
              <p className="text-sm font-semibold">Vos portraits</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {variants.map((v) =>
                  v.url ? (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => pick(v)}
                      className={`overflow-hidden rounded-lg border-2 ${portrait === v.url ? "border-secondary" : "border-transparent"}`}
                      aria-label="Utiliser ce portrait"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={v.url}
                        alt="Portrait généré"
                        className="aspect-3/4 w-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  ) : null,
                )}
              </div>
            </div>
          ) : null}
        </section>

        <section
          aria-labelledby="export"
          className="rounded-box border border-base-300 bg-base-100 p-4"
        >
          <h2 id="export" className="font-display text-xl font-semibold">
            4. Télécharger
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(Object.keys(CARD_FORMATS) as CardFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                className="btn btn-outline btn-sm justify-start"
                onClick={() => exportAs(f)}
                disabled={busy !== null}
              >
                {busy === f ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : null}
                {CARD_FORMATS[f].label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

/** Zone de téléversement photo à la charte Madéwo (aperçu, glisser-déposer, changer/retirer). */
function PhotoDropzone({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && /^image\/(jpeg|png|webp)$/.test(dropped.type)) {
      onChange(dropped);
    }
  }

  return (
    <div className="block sm:col-span-2 first:sm:col-span-1 last:sm:col-span-1">
      <span className="label mb-1.5 text-xs font-medium text-base-content/80">
        {label}
      </span>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`group relative flex cursor-pointer items-center gap-3.5 rounded-2xl border transition-all ${
          file
            ? "border-accent/60 bg-base-200/50 p-2.5 pr-3 hover:border-primary/60"
            : dragOver
              ? "border-dashed border-primary bg-base-200 p-4 ring-2 ring-primary/15"
              : "border-dashed border-accent/70 bg-base-200/35 p-4 hover:border-primary hover:bg-base-200/70"
        }`}
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            onChange(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />

        {file && previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local blob: avant envoi */}
            <img
              src={previewUrl}
              alt=""
              className="size-14 shrink-0 rounded-xl border border-accent/40 object-cover object-top shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-base-content">
                {file.name}
              </p>
              <p className="text-xs text-base-content/65">
                {formatFileSize(file.size)} · Prête à envoyer
              </p>
            </div>
            <span className="btn btn-outline btn-primary btn-xs shrink-0 rounded-full px-3">
              Changer
            </span>
            <button
              type="button"
              aria-label={`Retirer ${file.name}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange(null);
              }}
              className="flex size-7 shrink-0 items-center justify-center rounded-full border border-base-300 bg-base-100 text-base-content/60 transition-colors hover:border-error/40 hover:text-error"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </>
        ) : (
          <>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-base-100 text-primary shadow-sm ring-1 ring-accent/45 transition-transform group-hover:scale-105 group-hover:text-secondary">
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 16.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5M12 15V4m0 0-4 4m4-4 4 4" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-primary">
                Choisir une photo
              </p>
              <p className="text-xs text-base-content/65">
                JPG, PNG ou WebP · cliquez ou glissez-déposez
              </p>
            </div>
          </>
        )}
      </label>
    </div>
  );
}
