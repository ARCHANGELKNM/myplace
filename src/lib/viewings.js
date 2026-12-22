import { inArray } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";

export function serializeViewing(row, property) {
  return {
    id: row.id,
    reference: row.reference,
    propertySlug: property?.slug ?? null,
    propertyName: property?.name ?? null,
    contactName: row.contactName,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    requestedDate: row.requestedDate,
    requestedTime: row.requestedTime,
    message: row.message,
    status: row.status,
    communicationChannel: row.communicationChannel ?? "whatsapp",
    respondedAt: row.respondedAt,
    createdAt: row.createdAt,
  };
}

export async function withProperties(rows) {
  if (rows.length === 0) return [];
  const db = getDb();
  const props = await db
    .select({ id: schema.properties.id, slug: schema.properties.slug, name: schema.properties.name })
    .from(schema.properties)
    .where(inArray(schema.properties.id, rows.map((r) => r.propertyId)));
  const byId = new Map(props.map((p) => [p.id, p]));
  return rows.map((r) => serializeViewing(r, byId.get(r.propertyId)));
}
