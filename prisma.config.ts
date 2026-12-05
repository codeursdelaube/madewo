import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Même convention que Next.js : .env.local prioritaire sur .env.
config({ path: [".env.local", ".env"], quiet: true });

// Les migrations passent par la connexion directe (port 5432) : le pooler Supabase en mode
// transaction (port 6543) ne supporte pas les migrations. L'application, elle, utilise
// DATABASE_URL (pooler) via l'adaptateur pg — voir lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? "",
  },
});
