import { getDbUser, serializeUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json } from "@/lib/http.js";

/**
 * Current app user, upserted by email from the Kinde session.
 * The Kinde subject id is never stored or returned.
 */
async function me() {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");
  return json({ user: serializeUser(user) });
}

export const GET = handle(me);
export const POST = handle(me);
