import type { SubEventKind } from "@/lib/events";

/**
 * Checklist préremplie (jours par rapport au jour J), selon les cérémonies prévues :
 * une tâche avec `kind` n'est proposée que si le mariage comporte cette cérémonie.
 */
export const DEFAULT_CHECKLIST: {
  label: string;
  offset: number;
  kind?: SubEventKind;
}[] = [
  { label: "Fixer la date et le budget global", offset: -180 },
  {
    label: "Rencontrer les deux familles (démarches de la dot)",
    offset: -180,
    kind: "TRADITIONAL",
  },
  {
    label: "Réserver la salle de réception",
    offset: -150,
    kind: "RECEPTION",
  },
  { label: "Choisir le traiteur", offset: -150 },
  { label: "Réserver le photographe ou le vidéaste", offset: -120 },
  { label: "Réserver la musique (DJ, orchestre, fanfare)", offset: -120 },
  { label: "Commander les tenues (pagnes, robes, costumes)", offset: -90 },
  { label: "Réunir la liste de la dot", offset: -90, kind: "TRADITIONAL" },
  {
    label: "Rencontrer l'officiant et préparer la cérémonie religieuse",
    offset: -90,
    kind: "RELIGIOUS",
  },
  { label: "Constituer la liste des invités", offset: -75 },
  {
    label: "Se renseigner à la mairie et déposer le dossier de mariage civil",
    offset: -60,
    kind: "CIVIL",
  },
  {
    label: "Choisir les témoins du mariage civil",
    offset: -60,
    kind: "CIVIL",
  },
  { label: "Créer la carte d'invitation", offset: -60 },
  { label: "Envoyer les invitations", offset: -45 },
  { label: "Relancer les invités sans réponse", offset: -21 },
  { label: "Faire le plan de table", offset: -14, kind: "RECEPTION" },
  { label: "Confirmer les prestataires et les horaires", offset: -14 },
  { label: "Choisir et inviter les agents d'accueil", offset: -7 },
  { label: "Préparer le jour J sur les téléphones des agents", offset: -1 },
  { label: "Envoyer le rappel de la veille aux invités", offset: -1 },
  { label: "Profiter de votre journée 🎉", offset: 0 },
  { label: "Remercier les invités", offset: 3 },
  { label: "Régler les derniers prestataires", offset: 7 },
];

/** Tâches adaptées aux cérémonies du mariage. */
export function checklistFor(kinds: string[]) {
  const set = new Set(kinds);
  return DEFAULT_CHECKLIST.filter((t) => !t.kind || set.has(t.kind));
}

export const VENDOR_KINDS = [
  "Salle",
  "Traiteur",
  "Boissons",
  "Musique",
  "Photo / vidéo",
  "Décoration",
  "Tenues",
  "Coiffure / maquillage",
  "Transport",
  "Autre",
] as const;
