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

test("ajouter et importer des invités, puis RSVP de l'invité avec QR", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);

  // Ajout manuel
  await page.goto(`/evenements/${event.id}/invites/ajouter`);
  await page.getByLabel("Nom (personne ou famille)").fill("Famille Mensah");
  await page.getByLabel("Numéro").fill("90 11 22 33");
  await page.getByLabel("Places").fill("3");
  await page.getByRole("checkbox", { name: "Réception" }).uncheck();
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("✓ Famille Mensah ajouté(e).")).toBeVisible({
    timeout: 30_000,
  });

  // Doublon refusé
  await page.getByLabel("Nom (personne ou famille)").fill("Autre Mensah");
  await page.getByLabel("Numéro").fill("+228 90 11 22 33");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(
    page.getByText(/déjà utilisé par « Famille Mensah »/),
  ).toBeVisible();

  // Import CSV : 2 valides, 1 doublon (même numéro, autre format), 1 invalide
  await page.goto(`/evenements/${event.id}/invites/importer`);
  await page
    .getByLabel(/Coller une liste/)
    .fill(
      [
        "nom;téléphone;catégorie;places",
        "Kossi Agbeko;91 00 00 01;Amis;1",
        "Ama Dzifa;0022891000002;Collègues;2",
        "Doublon;+22890112233;;1",
        "Sans numéro valide;12;;1",
      ].join("\n"),
    );
  await page.getByRole("button", { name: "Importer" }).click();
  await expect(page.getByText("2 invité(s) ajouté(s).")).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText("1 doublon(s) ignoré(s)")).toBeVisible();
  await expect(page.getByText(/Ligne 5 : numéro invalide/)).toBeVisible();

  // Liste + lien WhatsApp
  await page.goto(`/evenements/${event.id}/invites`);
  await expect(page.getByText("3 invitations · 6 places")).toBeVisible({
    timeout: 30_000,
  });
  const wa = page.getByRole("link", {
    name: "Envoyer sur WhatsApp à Famille Mensah",
  });
  await expect(wa).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/22890112233\?text=.*%2Fi%2F[A-Za-z0-9_-]{22}/,
  );

  const [guest] = await sql<{ token: string; id: string }>(
    `select token, id from guests where "eventId" = $1 and name = 'Famille Mensah'`,
    [event.id],
  );
  const access = await sql<{ subEventId: string }>(
    `select "subEventId" from guest_access where "guestId" = $1`,
    [guest.id],
  );
  expect(access).toHaveLength(1);

  // Page invité (sans session)
  await context.clearCookies();
  await page.goto(`/i/${guest.token}`);
  await expect(
    page.getByRole("heading", { name: "vous êtes invité·e" }),
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Ouvrir l'invitation" }).click();
  await expect(page.getByText("Mariage civil")).toBeVisible();
  await expect(page.getByText("Réception", { exact: true })).toHaveCount(0); // non convié
  await page.getByRole("radio", { name: "Je serai là" }).click();
  await page.getByLabel(/Nombre de personnes/).selectOption("2");
  await page.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(page.getByText("Vous avez confirmé votre présence")).toBeVisible(
    { timeout: 30_000 },
  );
  await expect(
    page.getByRole("img", { name: /QR code personnel/ }),
  ).toBeVisible();

  const [after] = await sql<{ rsvp: string; rsvpSeats: number }>(
    `select rsvp, "rsvpSeats" from guests where id = $1`,
    [guest.id],
  );
  expect(after).toMatchObject({ rsvp: "YES", rsvpSeats: 2 });

  const ics = await page.request.get(`/i/${guest.token}/calendrier`);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toContain("SUMMARY:Mariage civil — Afi & Kodjo");
  const png = await page.request.get(`/i/${guest.token}/qr`);
  expect(png.headers()["content-type"]).toBe("image/png");

  // Lien invalide (la réponse est streamée : on vérifie le contenu)
  await page.goto(`/i/${"x".repeat(22)}`);
  await expect(
    page.getByRole("heading", { name: "Invitation introuvable" }),
  ).toBeVisible();
});
