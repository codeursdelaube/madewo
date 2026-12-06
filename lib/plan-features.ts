import type { PlanKey } from "@/config/plans";

/** Fonctions de la phase 3 et forfait minimum (cohérent avec la page Tarifs). */
export const PLAN_FEATURES = {
  organisation: ["STANDARD", "PREMIUM"],
  seating: ["STANDARD", "PREMIUM"],
  souvenirs: ["PREMIUM"],
} as const satisfies Record<string, readonly PlanKey[]>;

export type PlanFeature = keyof typeof PLAN_FEATURES;

export function planAllows(
  plan: string | null | undefined,
  feature: PlanFeature,
) {
  return (PLAN_FEATURES[feature] as readonly string[]).includes(plan ?? "");
}

export const FEATURE_MIN_PLAN: Record<PlanFeature, string> = {
  organisation: "Standard",
  seating: "Standard",
  souvenirs: "Premium",
};
