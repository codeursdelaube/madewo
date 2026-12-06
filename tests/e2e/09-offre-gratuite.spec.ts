import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  signIn,
  sql,
  type TestUser,
} from "./helpers";

let user: TestUser;
test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("offre gratuite : activation sans paiement, limitée à 20 invités", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const code = randomBytes(4).toString("hex");
  const [event] = await sql<{ id: string }>(
    `insert into events (id, slug, "shortCode", title, "partnerOneName", "partnerTwoName", city, status, "createdById", "updatedAt")
     values (gen_random_uuid(), $1, $2, 'Ama & Kofi', 'Ama', 'Kofi', 'Lomé', 'DRAFT', $3, now()) returning id`,
    [`ama-et-kofi-${code}`, code, user.id],
  );
  await sql(
    `insert into event_members ("eventId", "profileId", role, "subEventIds") values ($1, $2, 'OWNER', '{}')`,
    [event.id, user.id],
  );

  await page.goto(`/evenements/${event.id}/paiement`);
  await page.getByText("Gratuit", { exact: true }).first().click();
  // Pas de numéro mobile money demandé pour l'offre gratuite.
  await expect(page.getByLabel("Numéro")).toBeHidden();
  await page.getByRole("button", { name: "Activer gratuitement" }).click();
  await expect(page).toHaveURL(new RegExp(`/evenements/${event.id}$`), {
    timeout: 60_000,
  });

  const [after] = await sql<{
    status: string;
    plan: string;
    guestLimit: number;
    aiQuota: number;
  }>('select status, plan, "guestLimit", "aiQuota" from events where id = $1', [
    event.id,
  ]);
  expect(after).toMatchObject({
    status: "ACTIVE",
    plan: "GRATUIT",
    guestLimit: 20,
    aiQuota: 0,
  });
  expect(
    (await sql('select 1 from payments where "eventId" = $1', [event.id]))
      .length,
  ).toBe(0);

  // L'offre gratuite n'est plus proposée ; les forfaits payants, si.
  await page.goto(`/evenements/${event.id}/paiement`);
  await expect(page.getByText("Essentiel", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Activer gratuitement" }),
  ).toHaveCount(0);
});
