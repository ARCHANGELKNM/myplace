import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import {
  deletePropertyMedia,
  getPropertyBySlug,
  getPropertyRowBySlug,
  replacePropertyMedia,
} from "@/lib/properties.js";
import { propertyPatchSchema } from "@/lib/validation.js";

async function authorize(slug) {
  const user = await getDbUser();
  if (!user) return { response: errorResponse(401, "Authentication required") };
  const row = await getPropertyRowBySlug(slug);
  if (!row) return { response: errorResponse(404, "Property not found") };
  if (user.role !== "admin" && row.landlordId !== user.id) {
    return { response: errorResponse(403, "You can only manage your own properties") };
  }
  return { user, row };
}

export const GET = handle(async (_request, { params }) => {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return errorResponse(404, "Property not found");
  return json({ property });
});

async function update(request, { params }) {
  const { slug } = await params;
  const { row, response } = await authorize(slug);
  if (response) return response;

  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(propertyPatchSchema, raw);
  if (invalid) return invalid;
  if (Object.keys(data).length === 0) return errorResponse(400, "No fields to update");

  const db = getDb();
  const { images, amenities, ...fields } = data;
  // Note: neon-http has no transaction support; writes are sequential.
  if (Object.keys(fields).length) {
    await db
      .update(schema.properties)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(schema.properties.id, row.id));
  }
  if (images !== undefined || amenities !== undefined) {
    await replacePropertyMedia(db, row.id, { images, amenities });
  }

  return json({ property: await getPropertyBySlug(row.slug) });
}

export const PATCH = handle(update);
export const PUT = handle(update);

export const DELETE = handle(async (_request, { params }) => {
  const { slug } = await params;
  const { row, response } = await authorize(slug);
  if (response) return response;

  const db = getDb();
  await deletePropertyMedia(db, row.id);
  await db.delete(schema.properties).where(eq(schema.properties.id, row.id));
  return json({ ok: true });
});
