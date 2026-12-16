import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import { getPropertyRowBySlug } from "@/lib/properties.js";
import { shortlistAddSchema, shortlistRemoveSchema } from "@/lib/validation.js";

async function requireUser() {
  const user = await getDbUser();
  if (!user) return { response: errorResponse(401, "Authentication required") };
  return { user };
}

async function slugsForUser(userId) {
  const db = getDb();
  const rows = await db
    .select({ slug: schema.properties.slug })
    .from(schema.shortlists)
    .innerJoin(schema.properties, eq(schema.shortlists.propertyId, schema.properties.id))
    .where(eq(schema.shortlists.userId, userId))
    .orderBy(desc(schema.shortlists.createdAt));
  return rows.map((r) => r.slug);
}

export const GET = handle(async () => {
  const { user, response } = await requireUser();
  if (response) return response;
  return json({ slugs: await slugsForUser(user.id) });
});

export const POST = handle(async (request) => {
  const { user, response } = await requireUser();
  if (response) return response;

  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(shortlistAddSchema, raw);
  if (invalid) return invalid;

  const slugs = data.slugs ?? [data.slug];
  const db = getDb();
  const rows = await db
    .select({ id: schema.properties.id, slug: schema.properties.slug })
    .from(schema.properties)
    .where(inArray(schema.properties.slug, slugs));
  if (rows.length !== slugs.length) {
    const found = new Set(rows.map((r) => r.slug));
    const missing = slugs.filter((s) => !found.has(s));
    return errorResponse(404, `Property not found: ${missing.join(", ")}`);
  }

  await db
    .insert(schema.shortlists)
    .values(rows.map((r) => ({ userId: user.id, propertyId: r.id })))
    .onConflictDoNothing();

  return json({ slugs: await slugsForUser(user.id) }, 201);
});

export const DELETE = handle(async (request) => {
  const { user, response } = await requireUser();
  if (response) return response;

  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(shortlistRemoveSchema, raw);
  if (invalid) return invalid;

  const property = await getPropertyRowBySlug(data.slug);
  if (!property) return errorResponse(404, "Property not found");

  const db = getDb();
  await db
    .delete(schema.shortlists)
    .where(
      and(
        eq(schema.shortlists.userId, user.id),
        eq(schema.shortlists.propertyId, property.id),
      ),
    );

  return json({ slugs: await slugsForUser(user.id) });
});
