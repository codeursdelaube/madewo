import "server-only";

import { createAdminClient } from "@/lib/supabase/server";

/** Buckets privés (accès uniquement via URL signée générée côté serveur). */
export type Bucket = "photos-source" | "cartes" | "album";

export async function uploadFile(
  bucket: Bucket,
  path: string,
  body: Uint8Array | Blob,
  contentType: string,
) {
  const { error } = await createAdminClient()
    .storage.from(bucket)
    .upload(path, body, { contentType, upsert: true });
  if (error) throw new Error(`Stockage : ${error.message}`);
  return path;
}

export async function signedUrl(
  bucket: Bucket,
  path: string,
  expiresIn = 3600,
) {
  const { data, error } = await createAdminClient()
    .storage.from(bucket)
    .createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

/** Supprime des fichiers d'un bucket (erreurs ignorées : la ligne en base fait foi). */
export async function removeFiles(bucket: Bucket, paths: string[]) {
  if (!paths.length) return;
  await createAdminClient().storage.from(bucket).remove(paths);
}

export async function downloadFile(bucket: Bucket, path: string) {
  const { data, error } = await createAdminClient()
    .storage.from(bucket)
    .download(path);
  if (error || !data) return null;
  return new Uint8Array(await data.arrayBuffer());
}

/** Image en data URI (pour le rendu serveur Satori). */
export async function dataUri(bucket: Bucket, path: string) {
  const ext = path.split(".").pop()?.toLowerCase();
  const mime =
    ext === "jpg" || ext === "jpeg"
      ? "image/jpeg"
      : ext === "webp"
        ? "image/webp"
        : "image/png";
  const bytes = await downloadFile(bucket, path);
  return bytes
    ? `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`
    : null;
}
