/**
 * Interrupteurs de fonctionnalités. La cagnotte est active par défaut ;
 * mettre NEXT_PUBLIC_FEATURE_POT=0 pour la désactiver si besoin.
 */
export const FEATURES = {
  pot: process.env.NEXT_PUBLIC_FEATURE_POT !== "0",
} as const;

export const SOON = "bientôt";
