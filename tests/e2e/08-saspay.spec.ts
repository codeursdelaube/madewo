import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  seedActiveEvent,
  signIn,
  sql,
  type TestUser,
} from "./helpers";

/**
 * Vrai parcours SasPay (API live) : création d'une session de paiement réelle, redirection vers
 * la page SasPay, annulation, puis constat de l'échec côté Madéwo. Aucun argent ne bouge.
 * Opt-in : E2E_SASPAY=1, avec un serveur lancé en PAYMENT_PROVIDER=saspay et
 * SASPAY_WEBHOOK_SECRET=e2e-webhook-secret.
 */
test.skip(!process.env.E2E_SASPAY, "E2E_SASPAY=1 pour tester SasPay en réel");
// Appels réels à SasPay : plus lent que les autres parcours.
test.setTimeout(420_000);

const API = process.env.SASPAY_API_URL ?? "https://api.saspay.me/api/v1";

let user: TestUser;
test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("SasPay : session réelle, annulation constatée, webhook falsifié refusé", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const { id: eventId } = await seedActiveEvent(user);

  await page.goto(`/evenements/${eventId}/paiement`);
  await page.getByText("Premium", { exact: true }).click();
  await page.getByLabel("Numéro").fill("90 12 34 56");
  await page.getByRole("button", { name: /^Payer/ }).click();
  await page.waitForURL(/checkout\.saspay\.me/, { timeout: 60_000 });

  const [payment] = await sql<{
    providerRef: string;
    externalId: string;
    provider: string;
    status: string;
  }>(
    'select "providerRef", "externalId", provider, status from payments where "eventId" = $1',
    [eventId],
  );
  expect(payment).toMatchObject({ provider: "SASPAY", status: "PENDING" });
  expect(payment.externalId).toBeTruthy();
  const firstCheckout = page.url();

  // Idempotence : un second « Payer » pour le même achat renvoie vers la même session.
  await page.goto(`/evenements/${eventId}/paiement`);
  await page.getByText("Premium", { exact: true }).click();
  await page.getByLabel("Numéro").fill("90 12 34 56");
  await page.getByRole("button", { name: /^Payer/ }).click();
  await page.waitForURL(/checkout\.saspay\.me/, { timeout: 60_000 });
  expect(page.url()).toBe(firstCheckout);
  expect(
    (
      await sql<{ n: string }>(
        'select count(*)::text as n from payments where "eventId" = $1',
        [eventId],
      )
    )[0].n,
  ).toBe("1");

  // Retour du client sans paiement : rien n'est activé.
  await page.goto(
    `/evenements/${eventId}/paiement/retour?ref=${encodeURIComponent(payment.providerRef)}`,
  );
  const plan = async () =>
    (
      await sql<{ plan: string }>("select plan from events where id = $1", [
        eventId,
      ])
    )[0].plan;
  expect(await plan()).toBe("STANDARD");

  // Session annulée chez SasPay → Madéwo constate l'échec en interrogeant l'API.
  const cancel = await fetch(
    `${API}/checkout-sessions/${payment.externalId}/cancel/`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.SASPAY_SECRET_KEY}` },
    },
  );
  expect(cancel.ok).toBe(true);
  await page.goto(
    `/evenements/${eventId}/paiement/retour?ref=${encodeURIComponent(payment.providerRef)}`,
  );
  await expect
    .poll(
      async () =>
        (
          await sql<{ status: string }>(
            'select status from payments where "providerRef" = $1',
            [payment.providerRef],
          )
        )[0].status,
      { timeout: 30_000 },
    )
    .toBe("FAILED");
  expect(await plan()).toBe("STANDARD");

  // Webhook : signature fausse ou périmée → ignoré (200 sans effet, SasPay teste l'URL ainsi).
  const body = JSON.stringify({ event: "transaction.success", data: {} });
  const bad = await page.request.post("/api/payments/webhook/saspay", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-webhook-signature": "0".repeat(64),
      "x-webhook-timestamp": String(Math.floor(Date.now() / 1000)),
    },
  });
  expect(bad.status()).toBe(200);
  expect(await bad.json()).toMatchObject({ received: false });
  const old = String(Math.floor(Date.now() / 1000) - 3600);
  const stale = await page.request.post("/api/payments/webhook/saspay", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-webhook-signature": createHmac("sha256", "e2e-webhook-secret")
        .update(`${old}.${body}`)
        .digest("hex"),
      "x-webhook-timestamp": old,
    },
  });
  expect(stale.status()).toBe(200);
  expect(await stale.json()).toMatchObject({ received: false });
  // Signature valide et récente → accepté (et rien ne change : la session est annulée).
  const now = String(Math.floor(Date.now() / 1000));
  const good = await page.request.post("/api/payments/webhook/saspay", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-webhook-signature": createHmac("sha256", "e2e-webhook-secret")
        .update(`${now}.${body}`)
        .digest("hex"),
      "x-webhook-timestamp": now,
    },
  });
  expect(good.status()).toBe(200);
  expect(await plan()).toBe("STANDARD");
});
