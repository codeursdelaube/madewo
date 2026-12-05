import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  seedActiveEvent,
  signIn,
  sql,
  type TestUser,
} from "./helpers";

// Le service worker n'est actif qu'en production : E2E_PROD=1 (après npm run build).
test.skip(!process.env.E2E_PROD, "nécessite le build de production");

let user: TestUser;
test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("jour J sans réseau : la page du scanner se recharge et admet un invité", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  const civil = event.subEvents[0];
  const [g] = await sql<{ id: string }>(
    `insert into guests (id, "eventId", "shortCode", name, seats, token) values (gen_random_uuid(), $1, 'off001', 'Yawa Amegah', 2, $2) returning id`,
    [event.id, randomBytes(16).toString("base64url")],
  );
  await sql(
    `insert into guest_access ("guestId", "subEventId") values ($1, $2)`,
    [g.id, civil.id],
  );

  // Accès par le menu, comme un agent
  await page.goto("/scanner");
  await page.getByRole("link", { name: /Mariage civil/ }).click();
  await expect(page.getByText(/1 invités sur ce téléphone/)).toBeVisible({
    timeout: 60_000,
  });
  await page
    .waitForFunction(
      async () =>
        Boolean((await navigator.serviceWorker.ready).active) &&
        Boolean(navigator.serviceWorker.controller),
      null,
      { timeout: 30_000 },
    )
    .catch(async () => {
      await page.reload();
      await page.waitForFunction(
        () => Boolean(navigator.serviceWorker.controller),
        null,
        { timeout: 30_000 },
      );
    });
  // Laisse le temps au document d'être mis en cache
  await expect
    .poll(
      async () =>
        page.evaluate(
          async () =>
            (await (await caches.open("scanner-pages")).keys()).length,
        ),
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);

  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByText("Hors ligne — les scans sont gardés sur le téléphone"),
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("tab", { name: "Chercher un nom" }).click();
  await page.getByLabel("Nom de l'invité").fill("Yawa");
  await page.getByRole("button", { name: /Yawa Amegah/ }).click();
  await expect(page.getByText("Bienvenue")).toBeVisible();
  await expect(page.getByText("2 personnes")).toBeVisible();
  await page.getByText("Toucher pour scanner le suivant").click();

  await context.setOffline(false);
  await expect(page.getByText(/à synchroniser/)).toHaveCount(0, {
    timeout: 45_000,
  });
  const rows = await sql<{ result: string; seatsIn: number }>(
    `select result, "seatsIn" from scans where "guestId" = $1`,
    [g.id],
  );
  expect(rows).toEqual([{ result: "ADMITTED", seatsIn: 2 }]);
});
