import { desc, eq, inArray, or } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getCurrentUser } from "@/lib/auth.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import { getPropertyRowBySlug } from "@/lib/properties.js";
import { landlordConfirmationMessage, whatsappUrl } from "@/lib/whatsapp.js";
import { viewingCreateSchema } from "@/lib/validation.js";
import { withProperties } from "@/lib/viewings.js";

function randomReference(slug) {
  const clean = slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `NST-${clean}-${suffix}`;
}

export const POST = handle(async (request) => {
  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(viewingCreateSchema, raw);
  if (invalid) return invalid;

  const property = await getPropertyRowBySlug(data.propertySlug);
  if (!property) return errorResponse(404, "Property not found");

  // Link to an app account only when the signed-in session's email
  // matches the submitted contact email — an anonymous form fill must
  // never attach itself to someone else's account.
  let tenantId = null;
  const sessionUser = await getCurrentUser();
  if (sessionUser?.email && sessionUser.email.trim().toLowerCase() === data.email.trim().toLowerCase()) {
    const account = await getDbUser();
    tenantId = account?.id ?? null;
  }

  const db = getDb();
  // Landlord's WhatsApp number — the wa.me link targets the landlord, not the tenant.
  const [landlord] = await db
    .select({ whatsappPhone: schema.users.whatsappPhone })
    .from(schema.users)
    .where(eq(schema.users.id, property.landlordId));
  const landlordPhone = landlord?.whatsappPhone ?? null;

  let created = null;
  for (let attempt = 0; attempt < 10 && !created; attempt++) {
    try {
      const [row] = await db
        .insert(schema.viewings)
        .values({
          propertyId: property.id,
          tenantId,
          reference: randomReference(property.slug),
          contactName: data.name,
          contactEmail: data.email.trim().toLowerCase(),
          contactPhone: data.phone.trim(),
          requestedDate: data.date,
          requestedTime: data.time,
          message: data.message,
          communicationChannel: "whatsapp",
        })
        .returning();
      created = row;
    } catch (err) {
      // Reference collision — retry with a new one. Anything else bubbles.
      if (!String(err?.message ?? err).includes("viewings_reference_unique")) throw err;
    }
  }
  if (!created) return errorResponse(500, "Could not create viewing reference");

  const [serialized] = await withProperties([created]);

  const whatsappLink = whatsappUrl(landlordPhone, landlordConfirmationMessage({
    propertyName: property.name,
    address: property.address,
    city: property.city,
    date: data.date,
    time: data.time,
    reference: created.reference,
  }));

  return json(
    {
      viewing: serialized,
      whatsapp: {
        link: whatsappLink ?? null,
        message: landlordConfirmationMessage({
          propertyName: property.name,
          address: property.address,
          city: property.city,
          date: data.date,
          time: data.time,
          reference: created.reference,
        }),
      },
    },
    201,
  );
});

export const GET = handle(async (request) => {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");
  const db = getDb();

  const isLandlordScope =
    scope === "received" || (!scope && user.role === "landlord");

  if (isLandlordScope && (user.role === "landlord" || user.role === "admin")) {
    const myProps = await db
      .select({ id: schema.properties.id })
      .from(schema.properties)
      .where(eq(schema.properties.landlordId, user.id));
    const ids = myProps.map((p) => p.id);
    if (ids.length === 0) return json({ viewings: [] });
    const rows = await db
      .select()
      .from(schema.viewings)
      .where(inArray(schema.viewings.propertyId, ids))
      .orderBy(desc(schema.viewings.requestedDate), desc(schema.viewings.createdAt));
    return json({ viewings: await withProperties(rows) });
  }

  // Requests linked to the account, plus unlinked ones made with the
  // account's email while signed out (contactEmail is stored lowercased).
  const rows = await db
    .select()
    .from(schema.viewings)
    .where(
      or(
        eq(schema.viewings.tenantId, user.id),
        eq(schema.viewings.contactEmail, user.email),
      ),
    )
    .orderBy(desc(schema.viewings.requestedDate), desc(schema.viewings.createdAt));
  return json({ viewings: await withProperties(rows) });
});
