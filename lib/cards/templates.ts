import dotRoyal from "@/config/card-templates/dot-royal.json";
import egliseLumiere from "@/config/card-templates/eglise-lumiere.json";
import jardinRose from "@/config/card-templates/jardin-rose.json";
import kenteOr from "@/config/card-templates/kente-or.json";
import mairieIvoire from "@/config/card-templates/mairie-ivoire.json";
import minimalModerne from "@/config/card-templates/minimal-moderne.json";
import pagneWax from "@/config/card-templates/pagne-wax.json";
import receptionNuit from "@/config/card-templates/reception-nuit.json";

/** Template de carte (fichiers JSON dans config/card-templates : modifiables sans code). */
export type CardTemplate = {
  key: string;
  name: string;
  premium: boolean;
  tags: string[];
  background: string;
  pattern: "kente" | "wax" | "floral" | null;
  text: string;
  muted: string;
  ornament: string;
  frame: string;
  photo: { shape: "arch" | "rounded" | "circle" | "rect"; height: number };
  namesFont: "script" | "display";
  namesScale: number;
};

export const CARD_TEMPLATES = [
  dotRoyal,
  kenteOr,
  mairieIvoire,
  egliseLumiere,
  receptionNuit,
  pagneWax,
  jardinRose,
  minimalModerne,
] as CardTemplate[];

export function getTemplate(key: string | null | undefined): CardTemplate {
  return CARD_TEMPLATES.find((t) => t.key === key) ?? CARD_TEMPLATES[0];
}

export type CardTexts = {
  heading: string;
  one: string;
  two: string;
  date: string;
  time: string;
  venue: string;
  invite: string;
};

export const CARD_FORMATS = {
  story: { w: 1080, h: 1920, label: "Story / WhatsApp (1080×1920)" },
  post: { w: 1080, h: 1350, label: "Publication (1080×1350)" },
  og: { w: 1200, h: 630, label: "Aperçu de lien (1200×630)" },
  a5: { w: 1240, h: 1748, label: "PDF A5 à imprimer" },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;
