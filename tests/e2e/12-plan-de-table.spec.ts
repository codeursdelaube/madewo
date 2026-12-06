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

let user: TestUser;
test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("plan de table : tables, placement automatique par catégorie, capacité, page invité", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(300_000);
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  const guests = [
    ["Famille Mensah", "Famille mariée", 4, "YES"],
    ["Ama Kodjo", "Famille mariée", 2, "PENDING"],
    ["Kofi Lawson", "Amis", 2, "YES"],
    ["Yao Agbeko", "Amis", 1, "NO"],
  ] as const;
  const tokens: string[] = [];
  for (const [i, [name, category, seats, rsvp]] of guests.entries()) {
    const token = randomBytes(16).toString("base64url");
    tokens.push(token);
    const [g] = await sql<{ id: string }>(
      `insert into guests (id, "eventId", "shortCode", name, category, seats, token, rsvp, "rsvpSeats")
       values (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [
        event.id,
        `tab00${i}`,
        name,
        category,
        seats,
        token,
        rsvp,
        rsvp === "YES" ? seats : null,
      ],
    );
    await sql(
      `insert into guest_access ("guestId", "subEventId") select $1, id from sub_events where "eventId" = $2`,
      [g.id, event.id],
    );
  }

  await page.goto(`/evenements/${event.id}/tables`);
  // Première table (formulaire ouvert quand il n'y a aucune table).
  await page.getByLabel("Places").fill("6");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("Table 1", { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await page.getByText("+ Ajouter une table").click();
  await page
    .locator("details", { hasText: "+ Ajouter une table" })
    .getByLabel("Places")
    .fill("4");
  await page
    .locator("details", { hasText: "+ Ajouter une table" })
    .getByRole("button", { name: "Ajouter" })
    .click();
  await expect(page.getByText("Table 2", { exact: true })).toBeVisible({
    timeout: 60_000,
  });

  await page
    .getByRole("button", { name: "Placer automatiquement par catégorie" })
    .click();
  await expect(page.getByText("Invités sans table")).toHaveCount(0, {
    timeout: 60_000,
  });

  const seated = await sql<{ name: string; table: string | null }>(
    `select g.name, t.name as table from guests g left join seating_tables t on t.id = g."tableId" where g."eventId" = $1 order by g.name`,
    [event.id],
  );
  const tableOf = Object.fromEntries(seated.map((r) => [r.name, r.table]));
  // La famille de la mariée reste groupée (4 + 2 = 6 places), le refus n'est pas placé.
  expect(tableOf["Famille Mensah"]).toBe(tableOf["Ama Kodjo"]);
  expect(tableOf["Kofi Lawson"]).not.toBeNull();
  expect(tableOf["Yao Agbeko"]).toBeNull();

  // La table de l'invité s'affiche sur son pass.
  await page.goto(`/i/${tokens[0]}`);
  await expect(
    page.getByText(`Votre table : ${tableOf["Famille Mensah"]}`),
  ).toBeVisible({
    timeout: 60_000,
  });
});
