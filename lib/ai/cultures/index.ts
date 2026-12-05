import { akan } from "./akan";
import { bamileke } from "./bamileke";
import { ewe } from "./ewe";
import { fon } from "./fon";
import { moderne } from "./moderne";
import type { Culture } from "./types";
import { wolof } from "./wolof";
import { yoruba } from "./yoruba";

/** Ajouter une culture = ajouter un fichier dans ce dossier puis l'inscrire ici. */
export const CULTURES: Culture[] = [
  ewe,
  fon,
  akan,
  yoruba,
  wolof,
  bamileke,
  moderne,
];
export const CULTURE_KEYS = CULTURES.map((c) => c.key) as [string, ...string[]];
export function getCulture(key: string) {
  return CULTURES.find((c) => c.key === key) ?? null;
}
export type { Culture };
