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

test("créer un mariage puis activer le forfait par webhook (paiement simulé)", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);

  await page.goto("/evenements/nouveau");
  await page.getByLabel("Prénom de la mariée").fill("Akossiwa");
  await page.getByLabel("Prénom du marié").fill("Komlan");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Ville").fill("Lomé");
  await page.getByText("Mairie + réception").click();
  await page.getByRole("button", { name: "Continuer" }).click();

  const dates = page.locator('input[type="datetime-local"]');
  await expect(dates).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await dates.nth(i).fill(`2027-02-1${3 + i}T1${0 + i}:00`);
    await page
      .getByLabel("Lieu")
      .nth(i)
      .fill(i ? "Hôtel du 2 Février" : "Mairie de Lomé 1");
    await page
      .getByLabel("Adresse", { exact: true })
      .nth(i)
      .fill("Lomé centre");
  }
  // Date passée : refusée par le navigateur (min) ET par le serveur (on retire min pour le prouver).
  await expect(dates.first()).toHaveAttribute(
    "min",
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
  );
  await dates.evaluateAll((els) =>
    els.forEach((el) => el.removeAttribute("min")),
  );
  await dates.first().fill("2020-01-10T10:00");
  await page.getByRole("button", { name: "Créer mon mariage" }).click();
  await expect(
    page
      .getByText("La date ne peut pas être antérieure à aujourd'hui.")
      .first(),
  ).toBeVisible({ timeout: 60_000 });
  await dates.first().fill("2027-02-13T10:00");

  await page.getByRole("button", { name: "Créer mon mariage" }).click();

  await expect(page).toHaveURL(/\/evenements\/[0-9a-f-]{36}$/, {
    timeout: 60_000,
  });
  await expect(
    page.getByRole("heading", { name: "Akossiwa & Komlan" }),
  ).toBeVisible();
  await expect(page.getByText("Votre mariage est en brouillon")).toBeVisible();
  await expect(page.getByText("Mariage civil", { exact: true })).toBeVisible();
  const eventId = page.url().split("/").pop()!;

  // Paiement du forfait Standard
  await page.getByRole("link", { name: "Activer mon forfait" }).click();
  await page.getByText("Standard", { exact: true }).click();
  await page.getByLabel("Numéro").fill("90 12 34 56");
  await page.getByRole("button", { name: /^Payer/ }).click();

  // Page simulée de l'agrégateur → webhook signé
  await expect(page.getByText("Simulation · aucun argent réel")).toBeVisible({
    timeout: 60_000,
  });
  // Avant le webhook, rien n'est activé
  expect(
    (
      await sql<{ status: string }>("select status from events where id = $1", [
        eventId,
      ])
    )[0].status,
  ).toBe("DRAFT");
  await page.getByRole("button", { name: "Valider le paiement" }).click();

  await expect(page.getByText("Paiement confirmé")).toBeVisible({
    timeout: 60_000,
  });
  const [event] = await sql<{
    status: string;
    plan: string;
    guestLimit: number;
    aiQuota: number;
  }>('select status, plan, "guestLimit", "aiQuota" from events where id = $1', [
    eventId,
  ]);
  expect(event).toMatchObject({
    status: "ACTIVE",
    plan: "STANDARD",
    guestLimit: 300,
    aiQuota: 20,
  });

  // Webhook rejoué : idempotent
  const [payment] = await sql<{ providerRef: string }>(
    'select "providerRef" from payments where "eventId" = $1',
    [eventId],
  );
  const { signMockWebhookForTest } = await import("./webhook");
  const body = JSON.stringify({
    providerRef: payment.providerRef,
    status: "SUCCESS",
  });
  const res = await page.request.post("/api/payments/webhook/mock", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-mock-signature": signMockWebhookForTest(body),
    },
  });
  expect(await res.json()).toMatchObject({ received: true, changed: false });
  const bad = await page.request.post("/api/payments/webhook/mock", {
    data: body,
    headers: { "x-mock-signature": "0".repeat(64) },
  });
  expect(bad.status()).toBe(401);
  expect(
    (
      await sql<{ aiQuota: number }>(
        'select "aiQuota" from events where id = $1',
        [eventId],
      )
    )[0].aiQuota,
  ).toBe(20);
});
