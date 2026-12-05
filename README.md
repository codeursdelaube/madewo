# Madéwo — « Je vais te marier »

Application web installable (PWA) pour organiser un mariage : invitations virtuelles par IA,
envoi WhatsApp, QR code personnel par invité, contrôle d'entrée par scan, cagnotte optionnelle.

## Stack

| Couche | Choix |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Cache Components), TypeScript strict |
| Base, auth, stockage | Supabase (Postgres + RLS, Auth, Storage, Realtime) |
| ORM | Prisma 7.10 (schéma, migrations, requêtes serveur) — passage à Prisma 8 à sa sortie stable |
| UI | Tailwind CSS v4 + DaisyUI 5 (thème `madewo`, mode clair) |
| Animations | Motion (`motion/react`, LazyMotion chargé à la demande) + CSS |
| PWA | Manifest + service worker Serwist |
| Validation | Zod |

## Démarrer

```bash
npm install            # lance aussi `prisma generate`
cp .env.example .env.local   # puis renseigner les valeurs
npm run db:migrate     # applique les migrations (tables, RLS, buckets)
npm run dev            # http://localhost:3000
```

Build de production : `npm run build` (Next.js puis génération du service worker `public/sw.js`).

## Scripts

| Script | Rôle |
| --- | --- |
| `dev` / `build` / `start` | Next.js (le build génère aussi le service worker) |
| `lint` / `typecheck` | ESLint / TypeScript |
| `db:migrate` | `prisma migrate deploy` (connexion `DIRECT_URL`) |
| `db:migrate:dev` | crée une nouvelle migration en développement |
| `db:studio` | Prisma Studio |

## Structure

```
app/
  (marketing)/   landing, tarifs, faq, confidentialite, cgu, hors-ligne
  (auth)/        connexion (OTP SMS, Google, lien e-mail), auth/callback
  (app)/         espace organisateur (protégé par proxy.ts)
  manifest.ts  sw.ts
components/
  landing/  card/  motion/  pwa/  ui/
config/plans.ts        forfaits et prix (jamais en dur ailleurs)
lib/                   db (Prisma), supabase, i18n (fr/en), env, phone
prisma/
  schema.prisma
  migrations/          init + supabase_rls (RLS, trigger profils, buckets, realtime)
public/hero/           image du hero fournie (ne pas régénérer)
public/roses/          roses SVG générées depuis components/landing/rose-geometry.ts
```

## Sécurité

- Les clés `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `QR_SECRET` et les clés de paiement
  restent côté serveur : jamais de préfixe `NEXT_PUBLIC_`.
- RLS active sur toutes les tables ; les clients (rôles `anon` / `authenticated`) n'ont que des
  droits de lecture limités à leurs événements. Toutes les écritures passent par des Server Actions.
- Buckets `photos-source`, `cartes`, `album` privés (URLs signées générées par le serveur).

## Configuration Supabase à faire dans le tableau de bord

1. **Authentication → Sign In / Providers → Phone** : activer et brancher un fournisseur SMS
   (Twilio, MessageBird, Vonage…). Sans lui, l'OTP par SMS ne part pas.
2. **Authentication → Providers → Google** : activer, renseigner l'ID et le secret OAuth Google.
3. **Authentication → URL Configuration** : Site URL = URL de prod ; ajouter
   `http://localhost:3000/auth/callback` et `https://<domaine>/auth/callback` aux Redirect URLs.

## Avancement

- [x] Phase 0 — Next.js 16.5, Tailwind v4, DaisyUI (thème madewo), Motion, polices ;
  Supabase + Prisma + migrations + RLS ; PWA (manifest, service worker, icônes, bouton
  « Installer l'application ») ; `.env.example`. Reste : déploiement de prévisualisation Vercel.
- [x] Phase 1 — Landing (10 sections), hero avec la bague, pluie de pétales, carte 3D,
  démo du scan. Reste : valider Lighthouse mobile ≥ 90 sur l'URL Vercel (PageSpeed Insights).
- [ ] Phase 2 — MVP vendable.
- [ ] Phase 3 — Organisation complète.
