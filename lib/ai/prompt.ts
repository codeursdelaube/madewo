import type { Culture } from "./cultures";

export type PhotoMode = "COUPLE" | "SEPARATE";

/**
 * Prompt de portrait. Règles fixes : visages fidèles, AUCUN texte dans l'image (le texte de
 * la carte est dessiné par l'application), cadrage vertical pour la carte.
 */
export function portraitPrompt(
  mode: PhotoMode,
  culture: Culture,
  variant: number,
) {
  const subject =
    mode === "COUPLE"
      ? "Using the attached photo of the couple, create a new wedding portrait of these same two people."
      : "Using the two attached photos (first: one partner, second: the other partner), create a wedding portrait of these two people together, standing side by side, close and affectionate.";
  const poses = [
    "facing the camera, gentle smiles",
    "slightly turned toward each other, joyful",
    "the bride's hand resting on the groom's arm, elegant pose",
    "looking at each other, tender moment",
  ];
  return [
    subject,
    `They wear ${culture.attire}.`,
    `Setting: ${culture.setting}.`,
    `Pose: ${poses[variant % poses.length]}.`,
    "Preserve each person's face, skin tone, facial features, body shape and identity exactly; do not lighten or alter skin tone.",
    "Photorealistic, high-end wedding photography, sharp focus on faces, vertical 3:4 composition, half-body framing with space above the heads.",
    "Absolutely no text, no letters, no logos, no watermark, no frame in the image.",
  ].join(" ");
}
