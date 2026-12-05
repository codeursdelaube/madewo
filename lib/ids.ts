import "server-only";

import { randomBytes, randomInt } from "node:crypto";

/** Jeton de lien invité : 128 bits aléatoires, encodés en base64url (22 caractères). */
export function guestToken() {
  return randomBytes(16).toString("base64url");
}

// Alphabet sans caractères ambigus (0/O, 1/I/L) pour les codes courts.
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

/** Code court aléatoire (événement : 8 caractères, invité : 6). */
export function shortCode(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** Slug lisible et unique : « akossiwa-et-komlan-x7k2 ». */
export function eventSlug(a: string, b: string) {
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24);
  return `${clean(a) || "mariage"}-et-${clean(b) || "mariage"}-${shortCode(4)}`;
}
