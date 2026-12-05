/**
 * Interrupteurs de fonctionnalités. La cagnotte est prête mais BLOQUÉE pour le lancement :
 * mettre NEXT_PUBLIC_FEATURE_POT=1 (Vercel + .env.local) puis redéployer pour l'ouvrir.
 */
export const FEATURES = {
  pot: process.env.NEXT_PUBLIC_FEATURE_POT === "1",
} as const;

export const SOON = "bientôt";
