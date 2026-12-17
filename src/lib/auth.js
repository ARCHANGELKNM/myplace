import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { cookies } from "next/headers";
import { LANDLORD_ROLES, ROLE_COOKIE, hasAnyRole, normalizeRoleKeys, parseRoleCookie } from "@/lib/roles";

export async function getCurrentUser() {
  const { getUser } = getKindeServerSession();
  return getUser();
}

export async function getCurrentRoles() {
  const { getRoles } = getKindeServerSession();
  return getRoles();
}

/**
 * Every user has both capabilities by default. The cookie can only narrow them, so any
 * signed-in user can browse, book, list, and open the landlord dashboard.
 */
export async function getCurrentCapabilities() {
  const saved = parseRoleCookie((await cookies()).get(ROLE_COOKIE)?.value);
  const tokenKeys = normalizeRoleKeys(await getCurrentRoles());

  return {
    tenant: saved.tenant || tokenKeys.includes("tenant"),
    landlord: saved.landlord || tokenKeys.includes("landlord"),
    keys: [
      ...(saved.tenant || tokenKeys.includes("tenant") ? ["tenant"] : []),
      ...(saved.landlord || tokenKeys.includes("landlord") ? ["landlord"] : []),
    ],
  };
}

export async function getCurrentRoleKeys() {
  return (await getCurrentCapabilities()).keys;
}

export async function requireUser(postLoginRedirectURL) {
  const user = await getCurrentUser();
  if (!user) {
    const query = postLoginRedirectURL
      ? `?post_login_redirect_url=${encodeURIComponent(postLoginRedirectURL)}`
      : "";
    redirect(`/api/auth/login${query}`);
  }
  return user;
}

export async function requireRole(allowedRoles, nextPath) {
  const user = await getCurrentUser();
  const absoluteNext = nextPath ? `${process.env.KINDE_SITE_URL ?? ""}${nextPath}` : "";
  if (!user) {
    const query = absoluteNext ? `?post_login_redirect_url=${encodeURIComponent(absoluteNext)}` : "";
    redirect(`/api/auth/login${query}`);
  }

  const capabilities = await getCurrentCapabilities();
  if (!hasAnyRole(capabilities.keys, allowedRoles)) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/onboarding${query}`);
  }

  return { user, ...capabilities };
}
