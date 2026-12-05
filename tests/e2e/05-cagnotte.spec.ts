import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import {
  createTestUser,
  deleteTestUser,
  seedActiveEvent,
  signIn,
  sql,
  type TestUser,
} from "./helpers";

// Cagnotte bloquée tant que NEXT_PUBLIC_FEATURE_POT n'est pas à 1.
test.skip(process.env.NEXT_PUBLIC_FEATURE_POT !== "1", "cagnotte désactivée");

let user: TestUser;
test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("cagnotte : réglage, contribution par webhook avec commission, versement", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  await sql(`update events set "potEnabled" = false where id = $1`, [event.id]);
  const token = randomBytes(16).toString("base64url");
  await sql(
    `insert into guests (id, "eventId", "shortCode", name, seats, token) values (gen_random_uuid(), $1, 'pot001', 'Tonton Koffi', 1, $2)`,
    [event.id, token],
  );

  // Organisateur : activation
  await page.goto(`/evenements/${event.id}/cagnotte`);
  await page.getByLabel("Activer la cagnotte").check({ timeout: 60_000 });
  await page.getByLabel("Objectif (facultatif)").fill("100000");
  await page.getByLabel("Afficher le total collecté et les montants").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Cagnotte activée/)).toBeVisible({
    timeout: 30_000,
  });

  // Invité : contribution de 5 000 FCFA, commission affichée avant paiement
  await context.clearCookies();
  await page.goto(`/i/${token}`);
  await expect(
    page.getByRole("heading", { name: "Notre cagnotte de mariage" }),
  ).toBeVisible({ timeout: 60_000 });
  await page.getByText("5 000 FCFA", { exact: true }).first().click();
  await expect(page.getByText("Commission Madéwo (4 %)")).toBeVisible();
  await expect(page.getByText("4 800 FCFA")).toBeVisible();
  await page
    .getByLabel("Un mot pour les mariés (facultatif)")
    .last()
    .fill("Tous mes vœux !");
  await page
    .getByRole("textbox", { name: "Numéro mobile money" })
    .fill("90 00 00 09");
  await page.getByRole("button", { name: /^Participer/ }).click();

  await expect(page.getByText("Simulation · aucun argent réel")).toBeVisible({
    timeout: 60_000,
  });
  expect(
    await sql(
      `select 1 from contributions c join pots p on p.id = c."potId" where p."eventId" = $1`,
      [event.id],
    ),
  ).toHaveLength(0);
  await page.getByRole("button", { name: "Valider le paiement" }).click();
  await expect(
    page.getByText("Votre contribution de 5 000 FCFA est bien arrivée."),
  ).toBeVisible({ timeout: 60_000 });

  const [c] = await sql<{
    amount: number;
    displayName: string;
    message: string;
  }>(
    `select c.amount, c."displayName", c.message from contributions c join pots p on p.id = c."potId" where p."eventId" = $1`,
    [event.id],
  );
  expect(c).toMatchObject({
    amount: 5000,
    displayName: "Tonton Koffi",
    message: "Tous mes vœux !",
  });

  // Page invité : total visible
  await page.goto(`/i/${token}`);
  await expect(
    page.getByText("5 000 FCFA réunis · 1 participation(s)"),
  ).toBeVisible({ timeout: 30_000 });

  // Organisateur : net après commission puis versement
  await signIn(context, user, baseURL!);
  await page.goto(`/evenements/${event.id}/cagnotte`);
  await expect(page.getByText("après commission (200 FCFA)")).toBeVisible({
    timeout: 60_000,
  });
  await page
    .getByRole("textbox", { name: "Numéro qui reçoit le versement" })
    .fill("90 00 00 01");
  await page.getByRole("button", { name: "Demander le versement" }).click();
  await expect(page.getByText("Versement effectué.")).toBeVisible({
    timeout: 30_000,
  });
  const [payout] = await sql<{ amount: number; status: string }>(
    `select amount, status from payments where "eventId" = $1 and kind = 'PAYOUT'`,
    [event.id],
  );
  expect(payout).toMatchObject({ amount: 4800, status: "SUCCESS" });
});
