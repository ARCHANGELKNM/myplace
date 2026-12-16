import { defineConfig } from "drizzle-kit";

/**
 * Migrations must use Neon's direct (unpooled) URL: the pooled endpoint
 * cannot run DDL safely. Runtime code uses DATABASE_URL (pooled).
 * drizzle-kit loads .env.local automatically in this project layout;
 * fall back to DATABASE_URL when no unpooled URL is configured.
 */
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "Set DATABASE_URL_UNPOOLED (preferred) or DATABASE_URL in .env.local — see .env.example",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.js",
  out: "./drizzle",
  dbCredentials: { url },
  verbose: true,
  strict: true,
});
