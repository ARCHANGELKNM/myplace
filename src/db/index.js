import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";

/**
 * Runtime DB client (pooled Neon URL).
 * Migrations use DATABASE_URL_UNPOOLED instead — see drizzle.config.js.
 * Imported lazily via getDb() so pages that don't touch the DB still
 * build without DATABASE_URL set.
 */
let cached;

export function getDb() {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set (see .env.example)");
  }
  cached = drizzle(neon(url), { schema });
  return cached;
}

export { schema };
