import "server-only";

import QRCode from "qrcode";
import { env } from "@/lib/env";
import { deriveEventKey, signGuestQr } from "./token";

export function eventKeyFor(eventId: string, version: number) {
  return deriveEventKey(env.qrSecret(), eventId, version);
}

export async function guestQrValue(
  event: { id: string; shortCode: string; qrSecretVersion: number },
  guestShortCode: string,
) {
  const key = await eventKeyFor(event.id, event.qrSecretVersion);
  return signGuestQr(
    key,
    event.shortCode,
    guestShortCode,
    event.qrSecretVersion,
  );
}

/**
 * QR en SVG, correction d'erreur H (30 %) : on peut poser le logo Madéwo au centre
 * sans gêner la lecture.
 */
export async function qrSvg(
  value: string,
  opts: { dark?: string; light?: string } = {},
) {
  const svg = await QRCode.toString(value, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 1,
    color: { dark: opts.dark ?? "#2B1A1D", light: opts.light ?? "#FFFFFF" },
  });
  // Logo au centre (≈ 22 % de la largeur, sous la limite de 30 % de la correction H).
  const size = Number(svg.match(/viewBox="0 0 (\d+) (\d+)"/)?.[1] ?? 0);
  if (!size) return svg;
  const box = size * 0.24;
  const pos = (size - box) / 2;
  const logo = `<g transform="translate(${pos} ${pos})"><rect width="${box}" height="${box}" rx="${box * 0.22}" fill="#7A0F2B" stroke="#FFFFFF" stroke-width="${box * 0.08}"/><circle cx="${box * 0.41}" cy="${box * 0.55}" r="${box * 0.19}" fill="none" stroke="#C9A45C" stroke-width="${box * 0.06}"/><circle cx="${box * 0.59}" cy="${box * 0.55}" r="${box * 0.19}" fill="none" stroke="#C9A45C" stroke-width="${box * 0.06}"/><circle cx="${box * 0.59}" cy="${box * 0.35}" r="${box * 0.075}" fill="#E0102E" stroke="#F1DEB0" stroke-width="${box * 0.025}"/></g>`;
  return svg.replace("</svg>", `${logo}</svg>`);
}
