import type { CardStyleKey } from "@/components/card/InvitationCardPreview";

/** Style de carte par défaut selon la première cérémonie. */
export function defaultCardStyle(kind: string | undefined): CardStyleKey {
  switch (kind) {
    case "TRADITIONAL":
      return "dot";
    case "CIVIL":
      return "mairie";
    case "RELIGIOUS":
      return "eglise";
    default:
      return "reception";
  }
}
