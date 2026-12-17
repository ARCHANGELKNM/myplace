/**
 * Seed Neon with the original sample listings (now in ./seed-data.js —
 * no longer imported by the app; this script is its only consumer).
 *
 * Usage:
 *   set -a && source .env.local && set +a && \
 *   NODE_OPTIONS=--no-network-family-autoselection npm run db:seed
 *
 * The NODE_OPTIONS flag works around this machine having no IPv6 route
 * (Node fetch to Neon hangs otherwise). Idempotent: the seed landlord's
 * properties are deleted and re-inserted on every run. Viewings and
 * shortlists referencing them are cascade-deleted.
 */
import { existsSync, readFileSync } from "node:fs";
import { eq } from "drizzle-orm";

// Minimal .env.local loader so the script works without shell sourcing.
if (!process.env.DATABASE_URL && existsSync(new URL("../.env.local", import.meta.url))) {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

const { getDb, schema } = await import("../src/db/index.js");
const { properties } = await import("./seed-data.js");
const { replacePropertyMedia } = await import("../src/lib/properties.js");

const SEED_LANDLORD_EMAIL = (process.env.SEED_LANDLORD_EMAIL || "landlord@nestora.local")
  .trim()
  .toLowerCase();

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function parseAvailable(value) {
  if (!value || value === "Now") return null;
  const match = String(value).match(/([A-Za-z]{3,9})\.?\s+(\d{1,2})/);
  if (!match) return null;
  const month = MONTHS[match[1].slice(0, 3).toLowerCase()];
  if (month === undefined) return null;
  const day = Number(match[2]);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  let date = new Date(Date.UTC(today.getUTCFullYear(), month, day));
  if (date < today) date = new Date(Date.UTC(today.getUTCFullYear() + 1, month, day));
  return date.toISOString().slice(0, 10);
}

function parseMoney(value, fallback = 0) {
  if (typeof value === "number") return value;
  const match = String(value ?? "").match(/\$([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, "")) : fallback;
}

const db = getDb();

const [landlord] = await db
  .insert(schema.users)
  .values({
    email: SEED_LANDLORD_EMAIL,
    givenName: "Seed",
    familyName: "Landlord",
    role: "landlord",
  })
  .onConflictDoUpdate({
    target: schema.users.email,
    set: { role: "landlord", updatedAt: new Date() },
  })
  .returning();

await db.delete(schema.properties).where(eq(schema.properties.landlordId, landlord.id));

for (const p of properties) {
  const monthlyRent = p.monthlyRent ?? parseMoney(p.rent);
  const [row] = await db
    .insert(schema.properties)
    .values({
      landlordId: landlord.id,
      slug: p.id,
      name: p.name,
      address: p.address,
      city: p.city,
      lat: p.lat,
      lng: p.lng,
      type: p.type,
      monthlyRent,
      beds: p.beds ?? 0,
      baths: p.baths ?? 0,
      sqft: p.sqft ?? null,
      depositAmount: parseMoney(p.deposit, monthlyRent),
      availableFrom: parseAvailable(p.available),
      pets: Boolean(p.pets),
      furnished: Boolean(p.furnished),
      featured: Boolean(p.featured),
      status: p.status === "occupied" ? "occupied" : "vacant",
      description: p.description ?? null,
    })
    .returning();

  await replacePropertyMedia(db, row.id, {
    images: p.images?.length ? p.images : p.image ? [p.image] : [],
    amenities: p.amenities ?? [],
  });
}

console.log(`Seeded ${properties.length} properties for ${SEED_LANDLORD_EMAIL} (${landlord.id})`);
process.exit(0);
