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

test("invitation en anglais : choisie par l'organisateur, vue et remplie par l'invité", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  const token = randomBytes(16).toString("base64url");
  const [guest] = await sql<{ id: string }>(
    `insert into guests (id, "eventId", "shortCode", name, phone, seats, token) values (gen_random_uuid(), $1, 'eng001', 'Kwame Mensah', '+233201234567', 2, $2) returning id`,
    [event.id, token],
  );
  await sql(
    `insert into guest_access ("guestId", "subEventId") select $1, id from sub_events where "eventId" = $2`,
    [guest.id, event.id],
  );

  // L'organisateur choisit l'anglais.
  await page.goto(`/evenements/${event.id}/invites`);
  await page.getByLabel("Langue des invitations").selectOption("en");
  await expect
    .poll(
      async () =>
        (
          await sql<{ locale: string }>(
            "select locale from events where id = $1",
            [event.id],
          )
        )[0].locale,
      { timeout: 30_000 },
    )
    .toBe("en");

  // Le message WhatsApp préparé est en anglais.
  await page.reload();
  const wa = await page
    .locator('a[href^="https://wa.me/"]')
    .first()
    .getAttribute("href");
  expect(decodeURIComponent(wa!)).toContain("Hello Kwame");

  // L'invité voit sa page en anglais et répond.
  await page.goto(`/i/${token}`);
  await expect(page.getByText("Dear Kwame Mensah,")).toBeVisible({
    timeout: 60_000,
  });
  await expect(
    page.getByRole("heading", { name: "you are invited" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your schedule" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.lang)).toBe("en");
  await page.getByRole("radio", { name: "I'll be there" }).click();
  await page.getByRole("button", { name: "Send my answer" }).click();
  await expect(
    page.getByText("You have confirmed your attendance"),
  ).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText("Your entry pass")).toBeVisible();
});
