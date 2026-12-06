import { randomBytes } from "node:crypto";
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

test("souvenirs (Premium) : vœu et photo de l'invité, modération, mur projeté, remerciements", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(360_000);
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  await sql(`update events set plan = 'PREMIUM' where id = $1`, [event.id]);
  const token = randomBytes(16).toString("base64url");
  const [guest] = await sql<{ id: string }>(
    `insert into guests (id, "eventId", "shortCode", name, phone, seats, token, rsvp, "rsvpSeats")
     values (gen_random_uuid(), $1, 'sou001', 'Akua Boateng', '+22890000001', 1, $2, 'YES', 1) returning id`,
    [event.id, token],
  );
  await sql(
    `insert into guest_access ("guestId", "subEventId") select $1, id from sub_events where "eventId" = $2`,
    [guest.id, event.id],
  );

  // L'invité laisse un vœu et dépose une photo.
  await page.goto(`/i/${token}`);
  await page
    .getByRole("textbox", { name: "Tous nos vœux de bonheur…" })
    .fill("Tout le bonheur du monde à Afi et Kodjo !");
  await page.getByRole("button", { name: "Publier mon vœu" }).click();
  await expect(page.getByText("Merci ! Votre vœu est sur le mur.")).toBeVisible(
    {
      timeout: 60_000,
    },
  );
  await page
    .locator('input[type="file"]')
    .setInputFiles(path.join(process.cwd(), "public/hero/hero-kente.jpg"));
  await expect(page.getByText("1 photo ajoutée, merci !")).toBeVisible({
    timeout: 90_000,
  });
  expect(
    (await sql('select 1 from album_photos where "eventId" = $1', [event.id]))
      .length,
  ).toBe(1);

  // Le mur projeté (organisateur connecté) affiche le vœu.
  await page.goto(
    `/e/${(await sql<{ slug: string }>("select slug from events where id = $1", [event.id]))[0].slug}/mur`,
  );
  await expect(
    page.getByText("« Tout le bonheur du monde à Afi et Kodjo ! »"),
  ).toBeVisible({
    timeout: 60_000,
  });

  // Souvenirs : modération et remerciements.
  await page.goto(`/evenements/${event.id}/souvenirs`);
  await expect(
    page.getByRole("heading", { name: "Mur de vœux (1)" }),
  ).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByRole("heading", { name: "Album (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Masquer" }).click();
  await expect(page.getByRole("button", { name: "Réafficher" })).toBeVisible({
    timeout: 30_000,
  });
  const thanks = await page
    .getByRole("link", { name: "Remercier" })
    .getAttribute("href");
  expect(decodeURIComponent(thanks!)).toContain(
    "Merci d'avoir été à nos côtés",
  );

  // Vœu masqué : il disparaît du mur.
  await page.goto(
    `/e/${(await sql<{ slug: string }>("select slug from events where id = $1", [event.id]))[0].slug}/mur`,
  );
  await expect(page.getByText("Les premiers vœux arrivent…")).toBeVisible({
    timeout: 60_000,
  });

  // Forfait Standard : réservé au Premium, et plus de mur ni d'album côté invité.
  await sql(`update events set plan = 'STANDARD' where id = $1`, [event.id]);
  await page.goto(`/evenements/${event.id}/souvenirs`);
  await expect(
    page.getByRole("link", { name: "Passer au forfait Premium" }),
  ).toBeVisible({
    timeout: 60_000,
  });
  await page.goto(`/i/${token}`);
  await expect(
    page.getByText("Dear").or(page.getByText("Cher·e Akua Boateng,")),
  ).toBeVisible({
    timeout: 60_000,
  });
  await expect(
    page.getByRole("heading", { name: "Le mur de vœux" }),
  ).toHaveCount(0);
});
