import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getDbUser, serializeUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json, parseBody, validate } from "@/lib/http.js";
import { z } from "zod";

/**
 * Current app user, upserted by email from the Kinde session.
 * The Kinde subject id is never stored or returned.
 */
async function me() {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");
  return json({ user: serializeUser(user) });
}

const mePatchSchema = z.object({
  whatsappPhone: z.string().trim().max(40).nullish().transform((v) => v || null),
});

async function patchMe(request) {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");

  const { data: raw, response: badJson } = await parseBody(request);
  if (badJson) return badJson;
  const { data, response: invalid } = validate(mePatchSchema, raw);
  if (invalid) return invalid;

  const db = getDb();
  const [updated] = await db
    .update(schema.users)
    .set({ whatsappPhone: data.whatsappPhone, updatedAt: new Date() })
    .where(eq(schema.users.id, user.id))
    .returning();

  return json({ user: serializeUser(updated) });
}

export const GET = handle(me);
export const POST = handle(me);
export const PATCH = handle(patchMe);
