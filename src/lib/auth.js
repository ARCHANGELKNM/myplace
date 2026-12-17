import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { hasAnyRole, normalizeRoleKeys } from "@/lib/roles";
import { getPersonalOrg, getStoredRoleKeys, isManagementConfigured } from "@/lib/kindeAdmin";

export async function getCurrentUser() {
  const { getUser } = getKindeServerSession();
  return getUser();
}

export async function getCurrentRoles() {
  const { getRoles } = getKindeServerSession();
  return getRoles();
}

export async function getCurrentRoleKeys() {
  return normalizeRoleKeys(await getCurrentRoles());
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

  const roleKeys = await getCurrentRoleKeys();
  if (!hasAnyRole(roleKeys, allowedRoles)) {
    if (isManagementConfigured()) {
      try {
        const org = await getPersonalOrg(user);
        if (org) {
          const storedRoleKeys = await getStoredRoleKeys(user);
          if (hasAnyRole(storedRoleKeys, allowedRoles)) {
            const params = new URLSearchParams({
              org_code: org.code,
              post_login_redirect_url: absoluteNext || nextPath || "",
            });
            redirect(`/api/auth/login?${params.toString()}`);
          }
        }
      } catch {
        // fall through to onboarding below
      }
    }

    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/onboarding${query}`);
  }

  return { user, roleKeys };
}
