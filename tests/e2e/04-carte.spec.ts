import { writeFileSync } from "node:fs";
import path from "node:path";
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

test("studio de carte : modèle, textes, photo sans IA, exports et publication", async ({
  page,
  context,
  baseURL,
}, info) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  await page.goto(`/evenements/${event.id}/carte`);
  await expect(page.getByRole("heading", { name: "1. Modèle" })).toBeVisible({
    timeout: 60_000,
  });
  await page.screenshot({
    path: info.outputPath("debut.png"),
    fullPage: false,
  });

  await page.getByRole("button", { name: "Lumière d'église" }).click();
  await page
    .getByLabel("Phrase d'invitation")
    .fill("Votre présence illuminera notre jour");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Carte enregistrée.")).toBeVisible({
    timeout: 30_000,
  });

  // Premium verrouillé en Standard
  await page.getByRole("button", { name: "Kente d'or (Premium)" }).click();
  await expect(
    page.getByText("Modèle réservé au forfait Premium."),
  ).toBeVisible();

  // Mode C : photo sans IA, consentement obligatoire
  await page.getByText("C · Sans IA").click();
  await page
    .getByLabel("Photo", { exact: true })
    .setInputFiles(path.join(process.cwd(), "public/hero/hero-kente.jpg"));
  await page.getByRole("button", { name: "Utiliser cette photo" }).click();
  await expect(page.getByText("Cochez la case de consentement.")).toBeVisible();
  await page.getByLabel(/ont donné leur accord/).check();
  await page.getByRole("button", { name: "Utiliser cette photo" }).click();
  await expect(page.getByText("Photo ajoutée à la carte.")).toBeVisible({
    timeout: 60_000,
  });
  await page.screenshot({
    path: info.outputPath("studio.png"),
    fullPage: true,
  });

  const [card] = await sql<{
    id: string;
    portraitUrl: string;
    templateKey: string;
  }>(
    `select id, "portraitUrl", "templateKey" from cards where "eventId" = $1`,
    [event.id],
  );
  expect(card.templateKey).toBe("eglise-lumiere");
  // Extension tirée du contenu réel du fichier (JPEG), pas du type annoncé par le navigateur.
  expect(card.portraitUrl).toMatch(/^.+\/portrait-.+\.jpg$/);

  for (const f of ["story", "post", "og"]) {
    const res = await page.request.get(
      `/api/cards/${card.id}/render?format=${f}`,
      { timeout: 60_000 },
    );
    expect(res.headers()["content-type"]).toBe("image/png");
    const buf = await res.body();
    writeFileSync(info.outputPath(`export-${f}.png`), buf);
  }
  const pdf = await page.request.get(`/api/cards/${card.id}/render?format=a5`, {
    timeout: 60_000,
  });
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");

  await page
    .getByRole("button", { name: "Publier sur les invitations" })
    .click();
  await expect(page.getByText(/Carte publiée/)).toBeVisible({
    timeout: 30_000,
  });
  // Sans session, l'export est refusé
  await context.clearCookies();
  expect(
    (
      await page.request.get(`/api/cards/${card.id}/render?format=story`)
    ).status(),
  ).toBe(401);
});
