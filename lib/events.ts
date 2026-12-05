/** Types de sous-événements et préréglages selon le type de mariage. */
export const SUB_EVENT_KINDS = {
  TRADITIONAL: "Mariage traditionnel (dot)",
  CIVIL: "Mariage civil (mairie)",
  RELIGIOUS: "Bénédiction religieuse",
  RECEPTION: "Réception",
  OTHER: "Autre",
} as const;
export type SubEventKind = keyof typeof SUB_EVENT_KINDS;

export const WEDDING_TYPES = {
  COMPLET: {
    label: "Dot + mairie + église + réception",
    kinds: ["TRADITIONAL", "CIVIL", "RELIGIOUS", "RECEPTION"],
  },
  CIVIL_RELIGIEUX: {
    label: "Mairie + église + réception",
    kinds: ["CIVIL", "RELIGIOUS", "RECEPTION"],
  },
  TRADITIONNEL: {
    label: "Dot (mariage traditionnel) seule",
    kinds: ["TRADITIONAL"],
  },
  CIVIL: { label: "Mairie + réception", kinds: ["CIVIL", "RECEPTION"] },
  AUTRE: { label: "Autre / je compose moi-même", kinds: ["RECEPTION"] },
} as const satisfies Record<string, { label: string; kinds: SubEventKind[] }>;
export type WeddingType = keyof typeof WEDDING_TYPES;

export const SUB_EVENT_NAMES: Record<SubEventKind, string> = {
  TRADITIONAL: "La dot",
  CIVIL: "Mariage civil",
  RELIGIOUS: "Bénédiction nuptiale",
  RECEPTION: "Réception",
  OTHER: "Événement",
};
