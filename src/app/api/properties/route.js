import { getDb, schema } from "@/db/index.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import {
  getPropertyBySlug,
  listProperties,
  replacePropertyMedia,
  slugify,
  uniqueSlug,
} from "@/lib/properties.js";
import { propertySchema } from "@/lib/validation.js";

function parseFilters(searchParams) {
  const num = (key) => {
    const v = searchParams.get(key);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    q: searchParams.get("q") || undefined,
    city: searchParams.get("city") || undefined,
    type: searchParams.get("type") || undefined,
    status: searchParams.get("status") || undefined,
    minBeds: num("minBeds"),
    minRent: num("minRent"),
    maxRent: num("maxRent"),
    pets: searchParams.get("pets") === "true",
    featured: searchParams.get("featured") === "true",
    limit: num("limit"),
    offset: num("offset"),
  };
}

export const GET = handle(async (request) => {
  const { searchParams } = new URL(request.url);
  const filters = parseFilters(searchParams);

  // ?mine=1 — landlord's own listings (all statuses), requires auth.
  if (searchParams.get("mine") === "1") {
    const user = await getDbUser();
    if (!user) return errorResponse(401, "Authentication required");
    if (user.role !== "landlord" && user.role !== "admin") {
      return errorResponse(403, "Landlord role required");
    }
    const properties = await listProperties({ ...filters, mineLandlordId: user.id, status: "all" });
    return json({ properties });
  }

  const properties = await listProperties(filters);
  return json({ properties });
});

export const POST = handle(async (request) => {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");
  if (user.role !== "landlord" && user.role !== "admin") {
    return errorResponse(403, "Landlord role required");
  }

  const { data: raw, response } = await parseBody(request);
  if (response) return response;
  const { data, response: invalid } = validate(propertySchema, raw);
  if (invalid) return invalid;

  const db = getDb();
  const slug = await uniqueSlug(slugify(data.name));
  const { images, amenities, ...fields } = data;

  // Note: neon-http has no transaction support; writes are sequential.
  const [created] = await db
    .insert(schema.properties)
    .values({ ...fields, slug, landlordId: user.id })
    .returning();
  await replacePropertyMedia(db, created.id, { images, amenities });

  return json({ property: await getPropertyBySlug(created.slug) }, 201);
});
