import { and, asc, desc, eq, gte, ilike, inArray, lte, or } from "drizzle-orm";
import { getDb, schema } from "../db/index.js";
import { deleteImage } from "@/lib/storage.js";
import { normalizeImageUrls } from "./imageUrl.js";

export function formatMoney(n) {
  return `$${Math.round(Number(n ?? 0)).toLocaleString("en-US")}`;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatAvailable(availableFrom) {
  if (!availableFrom) return "Now";
  const date = availableFrom instanceof Date ? availableFrom : new Date(availableFrom);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (date <= today) return "Now";
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

/**
 * Shape the UI already consumes (PropertyCard, TenantExplorer, landlord
 * dashboard). `id` is the public slug so existing /tenant/[slug] links
 * keep working; the UUID stays server-side.
 */
export function serializeProperty(row, images = [], amenityNames = []) {
  const sorted = [...images].sort((a, b) => a.position - b.position);
  const imageUrls = normalizeImageUrls(sorted.map((i) => i.url));
  const monthlyRent = row.monthlyRent;
  return {
    id: row.slug,
    slug: row.slug,
    name: row.name,
    address: row.address,
    city: row.city,
    lat: row.lat,
    lng: row.lng,
    type: row.type,
    rent: `${formatMoney(monthlyRent)}/mo`,
    monthlyRent,
    beds: row.beds,
    baths: Number(row.baths),
    sqft: row.sqft ?? 0,
    deposit: row.depositAmount != null ? formatMoney(row.depositAmount) : formatMoney(monthlyRent),
    depositAmount: row.depositAmount,
    available: formatAvailable(row.availableFrom),
    availableFrom: row.availableFrom ? new Date(row.availableFrom).toISOString() : null,
    pets: row.pets,
    furnished: row.furnished,
    featured: row.featured,
    status: row.status,
    image: imageUrls[0] ?? "",
    images: imageUrls,
    amenities: amenityNames,
    description: row.description ?? "",
  };
}

async function loadRelations(propertyRows) {
  if (propertyRows.length === 0) return new Map();
  const db = getDb();
  const ids = propertyRows.map((p) => p.id);
  const imageRows = await db
    .select()
    .from(schema.propertyImages)
    .where(inArray(schema.propertyImages.propertyId, ids))
    .orderBy(asc(schema.propertyImages.position));
  const amenityRows = await db
    .select({
      propertyId: schema.propertyAmenities.propertyId,
      name: schema.amenities.name,
    })
    .from(schema.propertyAmenities)
    .innerJoin(schema.amenities, eq(schema.propertyAmenities.amenityId, schema.amenities.id))
    .where(inArray(schema.propertyAmenities.propertyId, ids));

  const byId = new Map(propertyRows.map((p) => [p.id, { images: [], amenities: [] }]));
  for (const img of imageRows) byId.get(img.propertyId)?.images.push(img);
  for (const a of amenityRows) byId.get(a.propertyId)?.amenities.push(a.name);
  return byId;
}

export async function serializeProperties(rows) {
  const rel = await loadRelations(rows);
  return rows.map((row) => serializeProperty(row, rel.get(row.id)?.images ?? [], rel.get(row.id)?.amenities ?? []));
}

export function slugify(name) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "property"
  );
}

/** Unique slug for a new property (appends -2, -3, ... on collision). */
export async function uniqueSlug(base) {
  const db = getDb();
  let candidate = base;
  let n = 2;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const [existing] = await db
      .select({ id: schema.properties.id })
      .from(schema.properties)
      .where(eq(schema.properties.slug, candidate));
    if (!existing) return candidate;
    candidate = `${base}-${n++}`;
  }
  throw new Error(`Could not generate a unique slug for "${base}"`);
}

export async function listProperties(filters = {}) {
  const db = getDb();
  const conditions = [];

  if (filters.mineLandlordId) {
    conditions.push(eq(schema.properties.landlordId, filters.mineLandlordId));
  } else if (filters.status && filters.status !== "all") {
    conditions.push(eq(schema.properties.status, filters.status));
  } else if (!filters.status) {
    conditions.push(eq(schema.properties.status, "vacant"));
  }
  if (filters.city) conditions.push(eq(schema.properties.city, filters.city));
  if (filters.type) conditions.push(eq(schema.properties.type, filters.type));
  if (filters.minBeds != null) conditions.push(gte(schema.properties.beds, filters.minBeds));
  if (filters.maxRent != null) conditions.push(lte(schema.properties.monthlyRent, filters.maxRent));
  if (filters.minRent != null) conditions.push(gte(schema.properties.monthlyRent, filters.minRent));
  if (filters.pets) conditions.push(eq(schema.properties.pets, true));
  if (filters.featured) conditions.push(eq(schema.properties.featured, true));
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    conditions.push(
      or(
        ilike(schema.properties.name, pattern),
        ilike(schema.properties.address, pattern),
        ilike(schema.properties.city, pattern),
        ilike(schema.properties.type, pattern),
      ),
    );
  }

  const limit = Math.min(Math.max(filters.limit ?? 100, 1), 200);
  const offset = Math.max(filters.offset ?? 0, 0);

  const rows = await db
    .select()
    .from(schema.properties)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(schema.properties.featured), desc(schema.properties.createdAt))
    .limit(limit)
    .offset(offset);

  return serializeProperties(rows);
}

export async function getPropertyBySlug(slug) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.slug, slug));
  if (!row) return null;
  const [serialized] = await serializeProperties([row]);

  // Attach the landlord's WhatsApp phone so tenants can contact them via wa.me.
  let landlordPhone = null;
  if (row.landlordId) {
    const [landlord] = await db
      .select({ whatsappPhone: schema.users.whatsappPhone })
      .from(schema.users)
      .where(eq(schema.users.id, row.landlordId));
    landlordPhone = landlord?.whatsappPhone ?? null;
  }

  return { ...serialized, landlordPhone };
}

export async function getPropertyRowBySlug(slug) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.slug, slug));
  return row ?? null;
}

/** Replace a property's images and amenities (sequential writes; neon-http has no transactions). */
async function deleteStoredImages(urls) {
  for (const url of urls) {
    try {
      await deleteImage(url);
    } catch (err) {
      // Never fail the update because a storage object could not be removed;
      // it will leak until cleaned up manually.
      console.warn("Could not delete orphaned image", url, err);
    }
  }
}

export async function replacePropertyMedia(db, propertyId, { images, amenities }) {
  if (images !== undefined) {
    const existing = await db
      .select({ url: schema.propertyImages.url })
      .from(schema.propertyImages)
      .where(eq(schema.propertyImages.propertyId, propertyId));
    const keep = new Set(images);
    await db.delete(schema.propertyImages).where(eq(schema.propertyImages.propertyId, propertyId));
    if (images.length) {
      await db.insert(schema.propertyImages).values(
        images.map((url, position) => ({ propertyId, url, position })),
      );
    }
    // Drop storage objects for images removed from the property (best-effort).
    await deleteStoredImages(existing.filter(({ url }) => !keep.has(url)).map(({ url }) => url));
  }
  if (amenities !== undefined) {
    await db
      .delete(schema.propertyAmenities)
      .where(eq(schema.propertyAmenities.propertyId, propertyId));
    for (const name of amenities) {
      const slug = slugify(name);
      const [amenity] = await db
        .insert(schema.amenities)
        .values({ name, slug })
        .onConflictDoUpdate({ target: schema.amenities.slug, set: { name } })
        .returning();
      await db
        .insert(schema.propertyAmenities)
        .values({ propertyId, amenityId: amenity.id })
        .onConflictDoNothing();
    }
  }
}

/** Remove stored image objects for a property (DB rows cascade on delete). */
export async function deletePropertyMedia(db, propertyId) {
  const rows = await db
    .select({ url: schema.propertyImages.url })
    .from(schema.propertyImages)
    .where(eq(schema.propertyImages.propertyId, propertyId));
  await deleteStoredImages(rows.map(({ url }) => url));
}
