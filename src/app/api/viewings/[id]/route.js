import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import { viewingStatusSchema } from "@/lib/validation.js";
import { serializeViewing } from "@/lib/viewings.js";

export const PATCH = handle(async (request, { params }) => {
  const { id } = await params;
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");

  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(viewingStatusSchema, raw);
  if (invalid) return invalid;

  const db = getDb();
  const [viewing] = await db
    .select()
    .from(schema.viewings)
    .where(eq(schema.viewings.id, id));
  if (!viewing) return errorResponse(404, "Viewing not found");

  const [property] = await db
    .select()
    .from(schema.properties)
    .where(eq(schema.properties.id, viewing.propertyId));

  const isLandlord = user.role === "admin" || property?.landlordId === user.id;
  // Tenant ownership: linked account, or the authenticated session email
  // matches the contact email used when signed out (same rule as GET).
  const isTenant =
    viewing.tenantId === user.id || viewing.contactEmail === user.email;

  if (!isLandlord && !isTenant) {
    return errorResponse(403, "You can only manage your own viewings");
  }
  // Tenants may only cancel (their own request); landlords confirm/cancel.
  if (isTenant && !isLandlord && data.status !== "cancelled") {
    return errorResponse(403, "Tenants can only cancel a viewing request");
  }
  if (viewing.status !== "pending" && data.status !== viewing.status) {
    return errorResponse(409, `Viewing is already ${viewing.status}`);
  }

  const [updated] = await db
    .update(schema.viewings)
    .set({
      status: data.status,
      respondedAt: data.status === "pending" ? viewing.respondedAt : new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.viewings.id, id))
    .returning();

  return json({ viewing: serializeViewing(updated, property) });
});
