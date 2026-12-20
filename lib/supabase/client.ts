"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authCookieOptions } from "./cookie-options";

/** Client Supabase navigateur (clé publique, soumis à la RLS) : auth et temps réel. */
export function createClient() {
  const secure =
    typeof window !== "undefined"
      ? window.location.protocol === "https:"
      : process.env.NODE_ENV === "production";

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookieOptions: authCookieOptions(secure) },
  );
}
