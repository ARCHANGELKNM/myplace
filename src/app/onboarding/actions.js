"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  ensurePersonalOrg,
  getPersonalOrg,
  getStoredRoleKeys,
  isManagementConfigured,
  setUserRole,
} from "@/lib/kindeAdmin";
import { ROLE_KEYS } from "@/lib/roles";

function validNext(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/landlord/dashboard";
}

function onboardingUrl(error, next) {
  const params = new URLSearchParams({ next });
  if (error) params.set("error", error);
  return `/onboarding?${params.toString()}`;
}

export async function saveRoles(formData) {
  const user = await getCurrentUser();
  const next = validNext(formData.get("next"));

  if (!user) {
    const siteUrl = process.env.KINDE_SITE_URL ?? "";
    redirect(`/api/auth/login?post_login_redirect_url=${encodeURIComponent(`${siteUrl}/onboarding`)}`);
  }

  if (!isManagementConfigured()) {
    redirect(onboardingUrl("not-configured", next));
  }

  const wantTenant = formData.get(ROLE_KEYS.TENANT) === "on";
  const wantLandlord = formData.get(ROLE_KEYS.LANDLORD) === "on";

  let org = null;
  try {
    org = await getPersonalOrg(user);
    if (wantLandlord && !org) {
      org = await ensurePersonalOrg(user);
    }

    if (org) {
      const stored = await getStoredRoleKeys(user);
      if (wantTenant !== stored.includes(ROLE_KEYS.TENANT)) {
        await setUserRole(user, org.code, ROLE_KEYS.TENANT, wantTenant);
      }
      if (wantLandlord !== stored.includes(ROLE_KEYS.LANDLORD)) {
        await setUserRole(user, org.code, ROLE_KEYS.LANDLORD, wantLandlord);
      }
    }
  } catch {
    redirect(onboardingUrl("save-failed", next));
  }

  const destination = wantLandlord
    ? next
    : next.startsWith("/tenant")
      ? next
      : "/tenant";

  if (org) {
    const siteUrl = process.env.KINDE_SITE_URL ?? "";
    const params = new URLSearchParams({
      org_code: org.code,
      post_login_redirect_url: `${siteUrl}${destination}`,
    });
    redirect(`/api/auth/login?${params.toString()}`);
  }

  redirect(destination);
}
