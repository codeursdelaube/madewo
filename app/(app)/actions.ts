"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  // « local » : ne déconnecte que cet appareil, pas les autres téléphones de l'organisateur.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
