import { randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";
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
 * Envoi WhatsApp automatique contre un FAUX service WhatsApp (port 3999), même API que
 * services/whatsapp. Opt-in : E2E_WHATSAPP=1, serveur lancé avec
 * WHATSAPP_SERVICE_URL=http://127.0.0.1:3999, WHATSAPP_SERVICE_TOKEN=e2e-token,
 * CRON_SECRET=e2e-cron.
 */
test.skip(
  !process.env.E2E_WHATSAPP,
  "E2E_WHATSAPP=1 pour tester l'envoi automatique",
);

type Received = {
  path: string;
  auth: string;
  body: { phone: string; text: string };
};
const received: Received[] = [];
let server: Server;
let user: TestUser;

test.beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      if (req.url === "/status") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({ state: "open", me: "22890000999@s.whatsapp.net" }),
        );
        return;
      }
      if (req.url === "/send" && req.method === "POST") {
        const body = JSON.parse(raw);
        received.push({
          path: req.url,
          auth: String(req.headers.authorization),
          body,
        });
        // Numéro qui n'est pas sur WhatsApp : le service répond 422.
        if (body.phone.endsWith("999")) {
          res.writeHead(422, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "not_on_whatsapp" }));
          return;
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true, id: "x" }));
        return;
      }
      res.writeHead(404).end();
    });
  });
  await new Promise<void>((r) => server.listen(3999, "127.0.0.1", r));
  user = await createTestUser();
});
test.afterAll(async () => {
  server?.close();
  if (user) await deleteTestUser(user);
});

test("envoi automatique des invitations et rappels J-7, sans doublon", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(300_000);
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  await sql(`update events set plan = 'PREMIUM' where id = $1`, [event.id]);
  for (const [i, name] of [
    "Esi Mensah",
    "Kwabena Owusu",
    "Yaw Sans WhatsApp",
  ].entries()) {
    const [g] = await sql<{ id: string }>(
      `insert into guests (id, "eventId", "shortCode", name, phone, seats, token)
       values (gen_random_uuid(), $1, $2, $3, $4, 1, $5) returning id`,
      [
        event.id,
        `wa00${i}`,
        name,
        i === 2 ? "+22890000999" : `+2289000010${i}`,
        randomBytes(16).toString("base64url"),
      ],
    );
    await sql(
      `insert into guest_access ("guestId", "subEventId") select $1, id from sub_events where "eventId" = $2`,
      [g.id, event.id],
    );
  }

  // Invitations automatiques.
  await page.goto(`/evenements/${event.id}/invites/envoi`);
  await page
    .getByRole("button", { name: /Envoyer automatiquement à 3 invités/ })
    .click();
  await expect(page.getByText(/2 envoyées · 1 échec/)).toBeVisible({
    timeout: 120_000,
  });
  // Le numéro hors WhatsApp n'a été tenté qu'une fois (pas de relance en boucle).
  expect(received.filter((r) => r.body.phone.endsWith("999"))).toHaveLength(1);
  const ok = received.filter((r) => !r.body.phone.endsWith("999"));
  expect(ok).toHaveLength(2);
  received.splice(0, received.length, ...ok);
  expect(received[0].auth).toBe("Bearer e2e-token");
  expect(received.map((r) => r.body.phone).sort()).toEqual([
    "22890000100",
    "22890000101",
  ]);
  expect(received[0].body.text).toMatch(/\/i\/[A-Za-z0-9_-]{22}/);
  const invited = await sql<{ n: string }>(
    `select count(*)::text as n from guests where "eventId" = $1 and "invitedAt" is not null`,
    [event.id],
  );
  expect(invited[0].n).toBe("2");

  // Rappels : mariage dans 7 jours, invités qui ont confirmé.
  await page.getByRole("checkbox", { name: /Rappels automatiques/ }).check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect
    .poll(
      async () =>
        (
          await sql<{ a: boolean }>(
            `select "autoReminders" as a from events where id = $1`,
            [event.id],
          )
        )[0].a,
      { timeout: 30_000 },
    )
    .toBe(true);
  await sql(
    `update sub_events set "startsAt" = now() + interval '7 days' where "eventId" = $1`,
    [event.id],
  );
  await sql(
    `update guests set rsvp = 'YES', "rsvpSeats" = 1 where "eventId" = $1`,
    [event.id],
  );

  const denied = await page.request.get("/api/cron/reminders");
  expect(denied.status()).toBe(401);
  const cron = () =>
    page.request.get("/api/cron/reminders", {
      headers: { authorization: "Bearer e2e-cron" },
      timeout: 120_000,
    });
  const first = await cron();
  expect(first.status()).toBe(200);
  const reminders = received.slice(2);
  expect(reminders.length).toBeGreaterThanOrEqual(2);
  expect(
    reminders.every((r) => r.body.text.includes("Plus qu'une semaine")),
  ).toBe(true);

  // Second passage le même jour : aucun doublon.
  const before = received.length;
  await cron();
  expect(received.length).toBe(before);
});
