/**
 * Forfaits Madéwo — prix INDICATIFS, à valider sur le marché.
 * Modifier ici uniquement : la landing, la page tarifs et le paiement lisent cette config.
 * Montants en FCFA (XOF), entiers.
 */
export type PlanKey = "GRATUIT" | "ESSENTIEL" | "STANDARD" | "PREMIUM";

export type PlanConfig = {
  key: PlanKey;
  name: string;
  price: number;
  currency: "XOF";
  /** null = illimité */
  guestLimit: number | null;
  aiGenerations: number;
  /** null = illimité */
  scanAgents: number | null;
  potIncluded: boolean;
  highlighted?: boolean;
  features: string[];
};

export const PLANS: PlanConfig[] = [
  {
    // Offre d'essai : activée sans paiement, limitée à 20 invités.
    key: "GRATUIT",
    name: "Gratuit",
    price: 0,
    currency: "XOF",
    guestLimit: 20,
    aiGenerations: 0,
    scanAgents: 1,
    potIncluded: false,
    features: [
      "Carte d'invitation (votre photo)",
      "Envoi WhatsApp manuel",
      "RSVP en temps réel",
      "QR code personnel par invité",
      "1 agent de scan",
    ],
  },
  {
    key: "ESSENTIEL",
    name: "Essentiel",
    price: 15_000,
    currency: "XOF",
    guestLimit: 100,
    aiGenerations: 6,
    scanAgents: 1,
    potIncluded: false,
    features: [
      "Carte d'invitation virtuelle",
      "Envoi WhatsApp manuel",
      "RSVP en temps réel",
      "QR code personnel par invité",
      "1 agent de scan",
    ],
  },
  {
    key: "STANDARD",
    name: "Standard",
    price: 35_000,
    currency: "XOF",
    guestLimit: 300,
    aiGenerations: 20,
    scanAgents: 3,
    potIncluded: true,
    highlighted: true,
    features: [
      "Tout l'Essentiel",
      "Plan de table",
      "Budget et checklist",
      "3 agents de scan",
      "Cagnotte en ligne",
    ],
  },
  {
    key: "PREMIUM",
    name: "Premium",
    price: 75_000,
    currency: "XOF",
    guestLimit: null,
    aiGenerations: 60,
    scanAgents: null,
    potIncluded: true,
    features: [
      "Tout le Standard",
      "Envoi WhatsApp automatique",
      "Mur de vœux et album partagé",
      "Agents de scan illimités",
      "Templates premium",
    ],
  },
];

/** Options à l'unité (prix indicatifs). */
export const ADDONS = [
  { key: "AI_10", label: "10 générations IA", price: 3_000 },
  { key: "GUESTS_100", label: "+100 invités", price: 10_000 },
  { key: "TEMPLATE_PREMIUM", label: "Template premium", price: 5_000 },
  { key: "PDF_HD", label: "Impression PDF haute définition", price: 2_000 },
  { key: "POT_ESSENTIEL", label: "Cagnotte (forfait Essentiel)", price: 5_000 },
] as const;

/** Commission Madéwo sur chaque contribution à la cagnotte (affichée avant paiement). */
export const POT_COMMISSION_RATE = 0.04;

/** Moyens de paiement mis en avant. */
export const PAYMENT_METHODS = [
  "Orange Money",
  "MTN MoMo",
  "Moov Money",
  "Wave",
  "T-Money",
  "Flooz",
] as const;

export function formatXof(amount: number, locale = "fr-FR") {
  return `${new Intl.NumberFormat(locale).format(amount)} FCFA`;
}
