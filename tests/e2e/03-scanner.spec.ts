import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { deriveEventKey, signGuestQr } from "../../lib/qr/token";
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

async function addGuest(
  eventId: string,
  name: string,
  code: string,
  seats: number,
  subEventIds: string[],
) {
  const [g] = await sql<{ id: string }>(
    `insert into guests (id, "eventId", "shortCode", name, seats, token, rsvp, "rsvpSeats") values (gen_random_uuid(), $1, $2, $3, $4, $5, 'YES', $4) returning id`,
    [eventId, code, name, seats, randomBytes(16).toString("base64url")],
  );
  for (const s of subEventIds)
    await sql(
      `insert into guest_access ("guestId", "subEventId") values ($1, $2)`,
      [g.id, s],
    );
  return g.id;
}

test("scanner : vérifications, hors ligne, synchronisation et conflit", async ({
  page,
  context,
  baseURL,
}) => {
  await signIn(context, user, baseURL!);
  const event = await seedActiveEvent(user);
  const [civil, reception] = event.subEvents;
  await addGuest(event.id, "Famille Mensah", "mens01", 2, [civil.id]);
  await addGuest(event.id, "Kossi Agbeko", "koss01", 1, [reception.id]);
  const amaId = await addGuest(event.id, "Ama Dzifa", "amad01", 1, [civil.id]);

  const key = await deriveEventKey(process.env.QR_SECRET!, event.id, 1);
  const qr = (code: string) => signGuestQr(key, event.shortCode, code, 1);
  const scan = async (value: string, extra: object = {}) => {
    const res = await page.request.post("/api/scan", {
      data: {
        clientId: randomUUID(),
        subEventId: civil.id,
        qr: value,
        scannedAt: new Date().toISOString(),
        deviceId: "e2e",
        ...extra,
      },
    });
    expect(res.ok()).toBeTruthy();
    return (await res.json()).outcome;
  };

  // Ordre des contrôles
  expect(await scan(await qr("mens01"))).toMatchObject({
    result: "ADMITTED",
    seatsIn: 2,
    guest: { name: "Famille Mensah" },
  });
  const again = await scan(await qr("mens01"));
  expect(again.result).toBe("ALREADY_FULL");
  expect(again.firstScan.by).toBe("Test E2E");
  expect(await scan(await qr("koss01"))).toMatchObject({
    result: "NOT_ALLOWED",
    allowed: ["Réception"],
  });
  const forged = (await qr("koss01")).replace(/\.[^.]+$/, ".AAAAAAAAAAAAAAAA");
  expect((await scan(forged)).result).toBe("INVALID");
  expect((await scan("bonjour")).result).toBe("INVALID");
  expect(
    (await scan(await signGuestQr(key, "zzzzzzzz", "mens01", 1))).result,
  ).toBe("INVALID"); // événement inconnu

  // Interface : préparation du jour J puis admission hors ligne par nom
  await page.goto(`/scanner/${civil.id}`);
  await expect(page.getByText(/3 invités sur ce téléphone/)).toBeVisible({
    timeout: 60_000,
  });
  await expect(
    page.getByText("2 arrivés / 3 attendus").or(page.getByText(/arrivés/)),
  ).toBeVisible();
  await context.setOffline(true);
  await expect(
    page.getByText("Hors ligne — les scans sont gardés sur le téléphone"),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Chercher un nom" }).click();
  await page.getByLabel("Nom de l'invité").fill("Ama");
  await page.getByRole("button", { name: /Ama Dzifa/ }).click();
  await expect(page.getByText("Bienvenue")).toBeVisible();
  await expect(
    page.getByText("Décision hors ligne — sera synchronisée"),
  ).toBeVisible();
  await page.getByText("Toucher pour scanner le suivant").click();
  await expect(page.getByText("1 à synchroniser")).toBeVisible();

  // Deuxième passage hors ligne : refusé localement
  await page.getByLabel("Nom de l'invité").fill("Ama");
  await page.getByRole("button", { name: /Ama Dzifa/ }).click();
  await expect(page.getByText("Déjà entré")).toBeVisible();
  await page.getByText("Toucher pour scanner le suivant").click();

  await context.setOffline(false);
  await expect(page.getByText("En ligne")).toBeVisible();
  await expect(page.getByText(/à synchroniser/)).toHaveCount(0, {
    timeout: 30_000,
  });
  const rows = await sql<{ result: string; seatsIn: number }>(
    `select result, "seatsIn" from scans where "guestId" = $1 order by "scannedAt"`,
    [amaId],
  );
  expect(rows.map((r) => r.result)).toEqual(["ADMITTED", "ALREADY_FULL"]);

  // Conflit : un autre appareil hors ligne avait aussi admis la famille Mensah → enregistré et signalé
  const res = await page.request.post("/api/scan/sync", {
    data: {
      subEventId: civil.id,
      scans: [
        {
          clientId: randomUUID(),
          subEventId: civil.id,
          qr: await qr("mens01"),
          scannedAt: new Date().toISOString(),
          deviceId: "e2e-2",
          localResult: "ADMITTED",
          localSeatsIn: 2,
        },
      ],
    },
  });
  expect(await res.json()).toMatchObject({ conflicts: 1 });

  // Révocation : l'ancien QR devient invalide
  await sql(`update events set "qrSecretVersion" = 2 where id = $1`, [
    event.id,
  ]);
  expect((await scan(await qr("amad01"))).result).toBe("INVALID");
});
