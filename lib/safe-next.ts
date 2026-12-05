/**
 * N'accepte que des chemins internes pour la redirection après connexion.
 * Refuse « //hote » et « /\hote » (que les navigateurs traitent comme une autre origine).
 */
export function safeNext(value: string | null | undefined) {
  return value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/tableau-de-bord";
}
