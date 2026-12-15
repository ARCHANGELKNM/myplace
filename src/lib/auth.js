import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { hasAnyRole, isSelfServeRole, normalizeRoleKeys, ROLE_COOKIE } from "@/lib/roles";

export async function getCurrentUser() {
  const { getUser } = getKindeServerSession();
  return getUser();
}

export async function getCurrentRoles() {
  const { getRoles } = getKindeServerSession();
  return getRoles();
}

export async function getCurrentRoleKeys() {
  const keys = normalizeRoleKeys(await getCurrentRoles());
  const cookieRole = (await cookies()).get(ROLE_COOKIE)?.value;
  if (isSelfServeRole(cookieRole) && !keys.includes(cookieRole)) {
    keys.push(cookieRole);
  }
  return keys;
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
  if (!user) {
    const absoluteNext = nextPath ? `${process.env.KINDE_SITE_URL ?? ""}${nextPath}` : "";
    const query = absoluteNext ? `?post_login_redirect_url=${encodeURIComponent(absoluteNext)}` : "";
    redirect(`/api/auth/login${query}`);
  }

  const roleKeys = await getCurrentRoleKeys();
  if (!hasAnyRole(roleKeys, allowedRoles)) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/onboarding${query}`);
  }

  return { user, roleKeys };
}
