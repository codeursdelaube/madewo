import { expect, test } from "@playwright/test";
import { createTestUser, deleteTestUser, signIn, type TestUser } from "./helpers";

let user: TestUser;

test.beforeAll(async () => {
  user = await createTestUser();
});
test.afterAll(async () => {
  if (user) await deleteTestUser(user);
});

test("espace protégé, déconnexion et redirections sûres", async ({
  page,
  context,
  baseURL,
}) => {
  // Non connecté : redirigé vers la connexion, avec la page demandée en « suite ».
  await page.goto("/tableau-de-bord");
  await expect(page).toHaveURL(/\/connexion\?suite=%2Ftableau-de-bord/);

  // Retour d'OAuth sans code : retour à la connexion avec un message.
  await page.goto("/auth/callback?suite=//evil.example");
  await expect(page).toHaveURL(/\/connexion\?erreur=1/);
  await expect(page.getByText("La connexion a échoué. Réessayez.")).toBeVisible();

  await signIn(context, user, baseURL!);
  await page.goto("/tableau-de-bord");
  await expect(page).toHaveURL(/\/tableau-de-bord$/);
  // Connecté : la page de connexion renvoie au tableau de bord.
  await page.goto("/connexion");
  await expect(page).toHaveURL(/\/tableau-de-bord$/);

  // Une liste d'invités hors ligne existe sur l'appareil…
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("madewo-scanner", 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore("manifests", { keyPath: "subEventId" });
          req.result.createObjectStore("queue", { keyPath: "clientId" });
        };
        req.onsuccess = () => {
          const tx = req.result.transaction("manifests", "readwrite");
          tx.objectStore("manifests").put({ subEventId: "x", guests: [] });
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
        };
        req.onerror = () => reject(req.error);
      }),
  );

  // Déconnexion depuis le menu
  await page.getByLabel("Menu").click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(new RegExp(`${baseURL}/?$`), { timeout: 60_000 });

  const left = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const req = indexedDB.open("madewo-scanner", 1);
        req.onsuccess = () => {
          const r = req.result
            .transaction("manifests")
            .objectStore("manifests")
            .count();
          r.onsuccess = () => resolve(r.result);
        };
      }),
  );
  expect(left).toBe(0);

  // Après déconnexion, l'espace organisateur est de nouveau fermé.
  await page.goto("/tableau-de-bord");
  await expect(page).toHaveURL(/\/connexion/);
  const cookies = await context.cookies();
  expect(cookies.some((c) => c.name.includes("auth-token") && c.value)).toBe(false);
});
