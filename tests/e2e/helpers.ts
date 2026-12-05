import { randomBytes } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { Client } from "pg";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export type TestUser = { id: string; email: string; password: string };

/** Crée un utilisateur confirmé (API admin) — aucun SMS ni e-mail envoyé. */
export async function createTestUser(): Promise<TestUser> {
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const email = `e2e-${randomBytes(5).toString("hex")}@example.com`;
  const password = randomBytes(18).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Test E2E" },
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  return { id: data.user.id, email, password };
}

/** Connecte l'utilisateur et pose les cookies de session @supabase/ssr dans le navigateur. */
export async function signIn(
  context: BrowserContext,
  user: TestUser,
  baseURL: string,
) {
  const jar = new Map<string, string>();
  const supabase = createServerClient(url, publishable, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) =>
        list.forEach(({ name, value }) =>
          value ? jar.set(name, value) : jar.delete(name),
        ),
    },
  });
  const { error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });
  if (error) throw error;
  await context.addCookies(
    [...jar].map(([name, value]) => ({
      name,
      value,
      url: baseURL,
      sameSite: "Lax" as const,
    })),
  );
}

/** Supprime les données de test (événements créés puis utilisateur). */
export async function deleteTestUser(user: TestUser) {
  const pg = new Client({ connectionString: process.env.DIRECT_URL });
  await pg.connect();
  try {
    const { rows } = await pg.query<{ id: string }>(
      'select id from events where "createdById" = $1',
      [user.id],
    );
    for (const { id } of rows) {
      await pg.query(
        'delete from contributions where "paymentId" in (select id from payments where "eventId" = $1)',
        [id],
      );
      await pg.query('delete from payments where "eventId" = $1', [id]);
      await pg.query("delete from events where id = $1", [id]);
    }
  } finally {
    await pg.end();
  }
  const admin = createClient(url, service, { auth: { persistSession: false } });
  await admin.auth.admin.deleteUser(user.id);
}

/** Requête SQL directe (vérifications). */
export async function sql<T extends object>(
  text: string,
  params: unknown[] = [],
) {
  const pg = new Client({ connectionString: process.env.DIRECT_URL });
  await pg.connect();
  try {
    return (await pg.query<T & Record<string, unknown>>(text, params))
      .rows as T[];
  } finally {
    await pg.end();
  }
}

/** Crée directement en base un événement ACTIF (forfait Standard) avec deux cérémonies. */
export async function seedActiveEvent(user: TestUser) {
  const code = randomBytes(4).toString("hex");
  const [event] = await sql<{ id: string; shortCode: string }>(
    `insert into events (id, slug, "shortCode", title, "partnerOneName", "partnerTwoName", city, status, plan, "guestLimit", "aiQuota", "potEnabled", "createdById", "activatedAt", "updatedAt")
     values (gen_random_uuid(), $1, $2, 'Afi & Kodjo', 'Afi', 'Kodjo', 'Lomé', 'ACTIVE', 'STANDARD', 300, 20, true, $3, now(), now()) returning id, "shortCode"`,
    [`afi-et-kodjo-${code}`, code, user.id],
  );
  await sql(
    `insert into event_members ("eventId", "profileId", role, "subEventIds") values ($1, $2, 'OWNER', '{}')`,
    [event.id, user.id],
  );
  const subs = await sql<{ id: string; name: string }>(
    `insert into sub_events (id, "eventId", kind, name, "startsAt", "venueName", address, position) values
     (gen_random_uuid(), $1, 'CIVIL', 'Mariage civil', '2027-03-06T10:00:00Z', 'Mairie de Lomé 1', 'Bd du 13 Janvier', 0),
     (gen_random_uuid(), $1, 'RECEPTION', 'Réception', '2027-03-06T19:00:00Z', 'Hôtel Sarakawa', 'Bd du Mono', 1)
     returning id, name`,
    [event.id],
  );
  return { ...event, subEvents: subs };
}
