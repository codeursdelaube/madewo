/**
 * Service worker Madéwo (Serwist).
 * Compilé après `next build` par `serwist build` (voir serwist.config.mjs) vers public/sw.js.
 *
 * - Précache des ressources statiques et des pages pré-rendues.
 * - Cache à l'exécution par défaut de Serwist (images, polices, JS, pages).
 * - Page de secours /hors-ligne quand une navigation échoue sans réseau.
 * Le scanner hors ligne (phase 2) s'appuiera en plus sur IndexedDB.
 */
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
  fallbacks: {
    entries: [
      {
        url: "/hors-ligne",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
