import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/index.js";
import { getCurrentRoleKeys, getCurrentUser } from "@/lib/auth.js";

/**
 * Identity model (see src/db/schema.js): the Kinde subject id is never
 * stored. The DB user is matched/upserted by the email from the Kinde
 * session; the subject is discarded after this lookup.
 *
 * Role source of truth is Kinde (getCurrentRoleKeys), mirrored into
 * users.role on every call.
 */
export function appRoleFromKeys(roleKeys) {
  if (roleKeys.includes("admin")) return "admin";
  if (roleKeys.includes("landlord")) return "landlord";
  return "tenant";
}

export async function getDbUser() {
  const kindeUser = await getCurrentUser();
  if (!kindeUser?.email) return null;

  const email = kindeUser.email.trim().toLowerCase();
  const role = appRoleFromKeys(await getCurrentRoleKeys());
  const db = getDb();
  const values = {
    email,
    givenName: kindeUser.given_name ?? null,
    familyName: kindeUser.family_name ?? null,
    pictureUrl: kindeUser.picture ?? null,
    role,
  };

  const [user] = await db
    .insert(schema.users)
    .values(values)
    .onConflictDoUpdate({
      target: schema.users.email,
      set: {
        givenName: values.givenName,
        familyName: values.familyName,
        pictureUrl: values.pictureUrl,
        role: values.role,
        updatedAt: new Date(),
      },
    })
    .returning();

  return user;
}

/** Public shape of the app user — never includes any Kinde identifier. */
export function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    givenName: user.givenName,
    familyName: user.familyName,
    pictureUrl: user.pictureUrl,
    whatsappPhone: user.whatsappPhone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function getUserByEmail(email) {
  if (!email) return null;
  const db = getDb();
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email.trim().toLowerCase()));
  return user ?? null;
}
