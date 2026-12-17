import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "@/lib/auth";

export async function redirectToDashboard() {
  await requireUser("/landlord/dashboard");
  redirect("/landlord/dashboard");
}

export async function redirectToTenant() {
  await requireUser("/tenant");
  redirect("/tenant");
}
