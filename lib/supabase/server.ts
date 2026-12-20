import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { env } from "@/lib/env";
import { authCookieOptions } from "./cookie-options";

/** Détecte si la requête arrive en HTTPS (y compris derrière un proxy comme Vercel). */
async function isSecureRequest() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return process.env.NODE_ENV === "production";
}

/** Client Supabase lié à la session de l'utilisateur (cookies). Soumis à la RLS. */
export async function createClient() {
  const cookieStore = await cookies();
  const secure = await isSecureRequest();
  const defaults = authCookieOptions(secure);

  return createServerClient(env.supabaseUrl(), env.supabasePublishableKey(), {
    cookieOptions: defaults,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, { ...defaults, ...options, secure });
          }
        } catch {
          // Appelé depuis un Server Component : le proxy rafraîchit la session.
        }
      },
    },
  });
}

/**
 * Client administrateur (clé secrète) : contourne la RLS.
 * Réservé au serveur : stockage privé, URLs signées, tâches techniques.
 */
export function createAdminClient() {
  return createSupabaseClient(env.supabaseUrl(), env.supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
