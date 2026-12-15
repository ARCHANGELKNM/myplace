"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { INTENDED_ROLE_COOKIE, ROLE_COOKIE, ROLE_KEYS, isSelfServeRole } from "@/lib/roles";

export async function chooseRole(formData) {
  const user = await getCurrentUser();
  if (!user) {
    const siteUrl = process.env.KINDE_SITE_URL ?? "";
    redirect(`/api/auth/login?post_login_redirect_url=${encodeURIComponent(`${siteUrl}/onboarding`)}`);
  }

  const role = formData.get("role");
  if (!isSelfServeRole(role)) {
    redirect("/onboarding");
  }

  const nextParam = formData.get("next");
  const next =
    typeof nextParam === "string" && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/landlord/dashboard";

  const cookieStore = await cookies();
  cookieStore.set(ROLE_COOKIE, role, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  cookieStore.delete(INTENDED_ROLE_COOKIE);

  if (role === ROLE_KEYS.LANDLORD) {
    redirect(next);
  }
  redirect(next.startsWith("/tenant") ? next : "/tenant");
}
