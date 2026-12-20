/**
 * Options de sécurité communes pour les cookies de session Supabase.
 * - `sameSite: "lax"` : protège contre le CSRF tout en gardant les redirections OAuth fonctionnelles.
 * - `secure` : activé dès que la requête est en HTTPS (production Vercel), désactivé en HTTP local
 *   pour ne pas casser `localhost` ni les tests E2E.
 * - `maxAge` : 400 jours (maximum autorisé par les navigateurs) pour éviter les reconnexions.
 * - `httpOnly: false` : requis par `@supabase/ssr` (`createBrowserClient` pour OTP/OAuth/Realtime).
 */
export const AUTH_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

export function authCookieOptions(secure: boolean) {
  return {
    path: "/",
    sameSite: "lax" as const,
    secure,
    maxAge: AUTH_COOKIE_MAX_AGE,
    httpOnly: false,
  };
}
