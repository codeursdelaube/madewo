/**
 * Jetons QR Madéwo — code PARTAGÉ entre le serveur et le scanner hors ligne (navigateur).
 * Uniquement Web Crypto (crypto.subtle), disponible dans Node 20+ et les navigateurs.
 *
 * Format : MDW1.<code événement>.<code invité>.<version>.<signature>
 *  - aucune donnée personnelle ;
 *  - signature = HMAC-SHA256(clé de l'événement, charge utile), tronquée à 96 bits (base64url) ;
 *  - clé de l'événement = HMAC-SHA256(QR_SECRET, "<eventId>:<qrSecretVersion>") : calculée
 *    côté serveur uniquement, puis remise au scanner pour la vérification hors ligne ;
 *  - incrémenter qrSecretVersion change la clé → tous les anciens QR deviennent invalides.
 */

export const QR_PREFIX = "MDW1";
const SIG_BYTES = 12;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlToBytes(value: string) {
  const b64 =
    value.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((value.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmac(keyBytes: Uint8Array, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(message)),
  );
}

/** Clé de signature propre à un événement et à une version (côté serveur uniquement). */
export async function deriveEventKey(
  masterSecret: string,
  eventId: string,
  version: number,
) {
  return toBase64Url(
    await hmac(encoder.encode(masterSecret), `${eventId}:${version}`),
  );
}

function payload(eventCode: string, guestCode: string, version: number) {
  return `${QR_PREFIX}.${eventCode}.${guestCode}.${version}`;
}

export async function signGuestQr(
  eventKey: string,
  eventCode: string,
  guestCode: string,
  version: number,
) {
  const p = payload(eventCode, guestCode, version);
  const sig = (await hmac(base64UrlToBytes(eventKey), p)).slice(0, SIG_BYTES);
  return `${p}.${toBase64Url(sig)}`;
}

export type ParsedQr = {
  eventCode: string;
  guestCode: string;
  version: number;
  signature: string;
};

/** Découpe un QR ; null si le format n'est pas celui de Madéwo. */
export function parseQr(raw: string): ParsedQr | null {
  const parts = raw.trim().split(".");
  if (parts.length !== 5 || parts[0] !== QR_PREFIX) return null;
  const [, eventCode, guestCode, v, signature] = parts;
  const version = Number(v);
  if (
    !/^[a-z0-9]{4,16}$/.test(eventCode) ||
    !/^[a-z0-9]{4,16}$/.test(guestCode)
  )
    return null;
  if (
    !Number.isInteger(version) ||
    version < 1 ||
    !/^[A-Za-z0-9_-]{8,32}$/.test(signature)
  )
    return null;
  return { eventCode, guestCode, version, signature };
}

/** Vérifie la signature en temps constant. */
export async function verifyQrSignature(eventKey: string, qr: ParsedQr) {
  const expected = (
    await hmac(
      base64UrlToBytes(eventKey),
      payload(qr.eventCode, qr.guestCode, qr.version),
    )
  ).slice(0, SIG_BYTES);
  let given: Uint8Array;
  try {
    given = base64UrlToBytes(qr.signature);
  } catch {
    return false;
  }
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ given[i];
  return diff === 0;
}
