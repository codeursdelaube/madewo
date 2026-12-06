"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { downscaleImage } from "@/lib/image-resize";

/**
 * Envoi de photos dans l'album : chaque photo est réduite sur le téléphone (≈ 300 Ko)
 * puis envoyée une par une, pour tenir sur une connexion lente.
 */
export function AlbumUpload({
  token,
  labels,
}: {
  token: string;
  /** « {done} » et « {total} » / « {n} » sont remplacés. */
  labels: {
    add: string;
    sending: string;
    doneOne: string;
    doneMany: string;
    error: string;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, 10);
    setBusy(true);
    let ok = 0;
    for (const [i, file] of list.entries()) {
      setStatus(
        labels.sending
          .replace("{done}", String(i + 1))
          .replace("{total}", String(list.length)),
      );
      const small = await downscaleImage(file, 1600, 0.82);
      const body = new FormData();
      body.append("photo", small);
      const res = await fetch(`/api/album/${encodeURIComponent(token)}`, {
        method: "POST",
        body,
      }).catch(() => null);
      if (res?.ok) ok++;
    }
    setBusy(false);
    setStatus(
      ok === list.length
        ? (ok > 1 ? labels.doneMany : labels.doneOne).replace("{n}", String(ok))
        : labels.error,
    );
    router.refresh();
  }

  return (
    <div className="grid gap-2">
      <label
        className={`btn btn-secondary rounded-full ${busy ? "btn-disabled" : ""}`}
      >
        {busy ? <span className="loading loading-spinner loading-sm" /> : null}
        {labels.add}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            void onFiles(e.currentTarget.files);
            e.currentTarget.value = "";
          }}
        />
      </label>
      {status ? (
        <p role="status" className="text-center text-sm text-base-content/75">
          {status}
        </p>
      ) : null}
    </div>
  );
}
