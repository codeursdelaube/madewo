import { expect, test } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  seedActiveEvent,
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

test("organisation : checklist, budget et prestataires (Standard), bloquée en Essentiel", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(300_000);
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  await page.goto(`/evenements/${event.id}/organisation`);

  // Checklist préremplie selon les cérémonies (mairie + réception), une seule fois.
  const EXPECTED = 20;
  await expect(page.getByRole("heading", { name: "Checklist" })).toBeVisible({
    timeout: 90_000,
  });
  const count = async () =>
    Number(
      (
        await sql<{ n: string }>(
          'select count(*)::text as n from checklist_tasks where "eventId" = $1',
          [event.id],
        )
      )[0].n,
    );
  expect(await count()).toBe(EXPECTED);
  await page.reload();
  expect(await count()).toBe(EXPECTED);

  // Cocher une tâche.
  await page.getByRole("checkbox", { name: "Choisir le traiteur" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Choisir le traiteur" }),
  ).toHaveAttribute("aria-checked", "true", { timeout: 30_000 });

  // Prestataire.
  await page.getByText("+ Ajouter un prestataire").click();
  const vendor = page.locator("details", {
    hasText: "+ Ajouter un prestataire",
  });
  await vendor.getByLabel("Nom").fill("Traiteur Délices");
  await vendor.getByLabel("Acompte versé (FCFA)").fill("200000");
  await vendor.getByLabel("Montant total (FCFA)").fill("500000");
  await vendor.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("Reste à payer : 300 000 FCFA")).toBeVisible({
    timeout: 30_000,
  });

  // Ligne de budget liée au prestataire.
  await page.getByText("+ Ajouter une ligne de budget").click();
  const budget = page.locator("details", {
    hasText: "+ Ajouter une ligne de budget",
  });
  await budget.getByLabel("Poste").fill("Traiteur");
  await budget.getByLabel("Prévu (FCFA)").fill("600000");
  await budget.getByLabel("Dépensé (FCFA)").fill("200000");
  await budget
    .getByLabel("Prestataire (facultatif)")
    .selectOption({ label: "Traiteur Délices" });
  await budget.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("200 000 FCFA / 600 000 FCFA")).toBeVisible({
    timeout: 30_000,
  });

  // Forfait Essentiel : fonction réservée, et les actions refusent.
  await sql(`update events set plan = 'ESSENTIEL' where id = $1`, [event.id]);
  await page.goto(`/evenements/${event.id}/organisation`);
  await expect(
    page.getByRole("link", { name: "Passer au forfait Standard" }),
  ).toBeVisible({ timeout: 60_000 });
});
