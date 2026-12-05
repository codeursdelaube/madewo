// @ts-check
// Construction du service worker après `next build` (compatible Turbopack).
import { serwist } from "@serwist/next/config";

export default serwist({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // Pages pré-rendues précachées (landing, tarifs, FAQ, hors-ligne…).
  precachePrerendered: true,
  // Sobriété des données : pas de précache des originaux du hero (Next sert des versions
  // optimisées, mises en cache à la demande) ni des grandes icônes.
  globIgnores: ["public/hero/**", "public/icons/*-512.png", "public/icons/*.svg"],
});
