import { z } from "zod";

/** Indicatifs proposés en priorité (Afrique de l'Ouest et centrale, puis France). */
export const COUNTRY_CODES = [
  { code: "+228", label: "Togo" },
  { code: "+229", label: "Bénin" },
  { code: "+225", label: "Côte d'Ivoire" },
  { code: "+221", label: "Sénégal" },
  { code: "+233", label: "Ghana" },
  { code: "+226", label: "Burkina Faso" },
  { code: "+223", label: "Mali" },
  { code: "+227", label: "Niger" },
  { code: "+224", label: "Guinée" },
  { code: "+237", label: "Cameroun" },
  { code: "+242", label: "Congo" },
  { code: "+243", label: "RD Congo" },
  { code: "+241", label: "Gabon" },
  { code: "+234", label: "Nigeria" },
  { code: "+33", label: "France" },
] as const;

/**
 * Normalise un numéro saisi en E.164 (+22890123456).
 * Accepte espaces, tirets, points, parenthèses et le préfixe 00.
 */
export function toE164(
  raw: string,
  defaultCountryCode = "+228",
): string | null {
  let s = raw.replace(/[\s.\-()]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (!s.startsWith("+")) s = `${defaultCountryCode}${s.replace(/^0+/, "")}`;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}

export const e164Schema = z
  .string()
  .regex(/^\+[1-9]\d{7,14}$/, "Numéro de téléphone invalide");
