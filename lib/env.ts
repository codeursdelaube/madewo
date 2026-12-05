/**
 * Accès typé aux variables d'environnement, avec erreur explicite si l'une manque.
 * Les fonctions sont paresseuses : le build fonctionne même sans les secrets.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Variable d'environnement manquante : ${name} (voir .env.example)`,
    );
  }
  return value;
}

export const env = {
  appUrl: () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabasePublishableKey: () =>
    required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseServiceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
  qrSecret: () => required("QR_SECRET"),
  geminiApiKey: () => required("GEMINI_API_KEY"),
  geminiImageModel: () =>
    process.env.GEMINI_IMAGE_MODEL ?? "gemini-nano-banana-2.1",
  supportWhatsapp: () => process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "",
  isSupabaseConfigured: () =>
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
};
