/**
 * Service worker Madéwo (Serwist).
 * Compilé après `next build` par `serwist build` (voir serwist.config.mjs) vers public/sw.js.
 *
 * - Précache des ressources statiques et des pages pré-rendues.
 * - Cache à l'exécution par défaut de Serwist (images, polices, JS, pages).
 * - Page de secours /hors-ligne quand une navigation échoue sans réseau.
 * - Pages du scanner gardées en cache (NetworkFirst, 4 s) : rechargeables sans réseau.
 *   Les données (invités, scans) sont dans IndexedDB, voir lib/scanner.
 */
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { ExpirationPlugin, NetworkFirst, Serwist } from "serwist";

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
  runtimeCaching: [
    {
      // Documents HTML du scanner (hors requêtes RSC de navigation côté client).
      matcher: ({ url, request, sameOrigin }) =>
        sameOrigin &&
        (url.pathname === "/scanner" || url.pathname.startsWith("/scanner/")) &&
        request.headers.get("RSC") !== "1" &&
        !url.searchParams.has("_rsc"),
      handler: new NetworkFirst({
        cacheName: "scanner-pages",
        networkTimeoutSeconds: 4,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 20,
            maxAgeSeconds: 3 * 24 * 3600,
          }),
        ],
      }),
    },
    ...defaultCache,
  ],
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
