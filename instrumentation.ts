/**
 * Au démarrage du serveur : signale les variables d'environnement manquantes
 * (noms seulement, jamais les valeurs) pour diagnostiquer un déploiement mal configuré.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "DATABASE_URL",
    "QR_SECRET",
  ];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length)
    console.error(`[config] Variables manquantes : ${missing.join(", ")}`);
}
