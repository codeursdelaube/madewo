"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Client Supabase navigateur (clé publique, soumis à la RLS) : auth et temps réel. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
