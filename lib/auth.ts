import "server-only";

import type { User } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/lib/db";
import type { MemberRole } from "@/lib/generated/prisma/enums";
import { createClient } from "@/lib/supabase/server";

/** Utilisateur Supabase de la requête en cours (mis en cache pour la durée du rendu). */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  // Le client Supabase lit l'heure (expiration du jeton) : on force le rendu à la requête
  // avant, sinon Next refuse la lecture de Date.now() pendant le pré-rendu.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Garantit l'existence du profil (le trigger SQL le crée normalement à l'inscription). */
const ensureProfile = cache(async (user: User) => {
  const phone = user.phone ? `+${user.phone.replace(/^\+/, "")}` : null;
  await db.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      fullName:
        (user.user_metadata?.full_name as string | undefined) ??
        (user.user_metadata?.name as string | undefined) ??
        "",
      phone,
      email: user.email ?? null,
    },
    update: {},
  });
});

/** Exige une session ; sinon redirige vers la connexion. */
export async function requireUser(next?: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user)
    redirect(
      next ? `/connexion?suite=${encodeURIComponent(next)}` : "/connexion",
    );
  await ensureProfile(user);
  return user;
}

export type EventAccess = {
  user: User;
  role: MemberRole;
  subEventIds: string[];
};

/**
 * Exige que l'utilisateur soit membre de l'événement avec l'un des rôles donnés.
 * Renvoie 404 sinon (on ne révèle pas l'existence d'un événement à un non-membre).
 */
export async function requireEventRole(
  eventId: string,
  roles: MemberRole[],
): Promise<EventAccess> {
  const user = await requireUser();
  if (!isUuid(eventId)) notFound();
  const member = await db.eventMember.findUnique({
    where: { eventId_profileId: { eventId, profileId: user.id } },
    select: { role: true, subEventIds: true },
  });
  if (!member || !roles.includes(member.role)) notFound();
  return { user, role: member.role, subEventIds: member.subEventIds };
}

export const MANAGERS: MemberRole[] = ["OWNER", "CO_ORGANIZER"];
export const OWNER_ONLY: MemberRole[] = ["OWNER"];
export const ALL_MEMBERS: MemberRole[] = ["OWNER", "CO_ORGANIZER", "SCANNER"];

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}
