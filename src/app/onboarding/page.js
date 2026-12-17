import { Suspense } from "react";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import { getCurrentRoleKeys, requireUser } from "@/lib/auth";
import { getPersonalOrg, getStoredRoleKeys, isManagementConfigured } from "@/lib/kindeAdmin";
import { ROLE_KEYS } from "@/lib/roles";
import { getDisplayName } from "@/lib/userDisplay";
import { saveRoles } from "./actions";

export const metadata = {
  title: "Your roles — Nestora",
  description:
    "Choose whether you use Nestora as a tenant, a landlord, or both. Roles are stored in your Kinde account.",
};

async function RolesSection({ searchParams }) {
  const params = await searchParams;
  const nextParam = params?.next;
  const next =
    typeof nextParam === "string" && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/landlord/dashboard";
  const error = params?.error;

  const siteUrl = process.env.KINDE_SITE_URL ?? "";
  const user = await requireUser(`${siteUrl}/onboarding`);

  const configured = isManagementConfigured();
  let org = null;
  let storedRoleKeys = [];
  if (configured) {
    try {
      org = await getPersonalOrg(user);
      storedRoleKeys = await getStoredRoleKeys(user);
    } catch {
      org = null;
      storedRoleKeys = [];
    }
  }

  const tokenRoleKeys = await getCurrentRoleKeys();
  const tenantOn = org ? storedRoleKeys.includes(ROLE_KEYS.TENANT) : true;
  const landlordOn = org
    ? storedRoleKeys.includes(ROLE_KEYS.LANDLORD)
    : tokenRoleKeys.includes(ROLE_KEYS.LANDLORD);

  return (
    <section className="bg-slate-50 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Your roles</h1>
        <p className="mt-2 text-slate-600" role="status">
          Signed in as <span className="font-medium text-slate-900">{getDisplayName(user)}</span>
          {user.email ? <> ({user.email})</> : null}. You can be a tenant, a landlord, or both —
          pick either or both below.
        </p>

        {error === "not-configured" && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
            Role management isn&apos;t configured on this site yet (Kinde Management API
            credentials are missing), so changes can&apos;t be saved right now.
          </p>
        )}
        {error === "save-failed" && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            Saving your roles failed. Please try again — if it keeps happening, an admin can
            set your roles in the Kinde dashboard instead.
          </p>
        )}

        <form
          action={saveRoles}
          className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <input type="hidden" name="next" value={next} />

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 has-checked:border-indigo-400 has-checked:bg-indigo-50">
            <input
              type="checkbox"
              name={ROLE_KEYS.TENANT}
              defaultChecked={tenantOn}
              disabled={!configured}
              className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600 disabled:opacity-40"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                I&apos;m a tenant
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-slate-600">
                Browse vacant properties, shortlist favourites, and book viewings. Tenant is
                the default for every signed-in user.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 has-checked:border-indigo-400 has-checked:bg-indigo-50">
            <input
              type="checkbox"
              name={ROLE_KEYS.LANDLORD}
              defaultChecked={landlordOn}
              disabled={!configured}
              className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600 disabled:opacity-40"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                I&apos;m a landlord
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-slate-600">
                List your own vacant properties from the landlord dashboard. Turning this on
                creates a personal organization in Kinde that stores your roles, so they
                follow you across devices.
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={!configured}
            className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Save roles
          </button>
        </form>

        <p className="mt-6 text-sm leading-6 text-slate-500">
          Roles are stored in your Kinde account and can be changed here anytime. Turning
          landlord off immediately removes dashboard access at your next sign-in refresh.
          {org ? " Your personal organization in Kinde stores both role flags." : ""}
        </p>
      </div>
    </section>
  );
}

export default function OnboardingPage({ searchParams }) {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-16 sm:py-20" aria-label="Loading your roles">
              <div className="mx-auto max-w-3xl">
                <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-8 h-64 animate-pulse rounded-2xl bg-slate-200" />
              </div>
            </section>
          }
        >
          <RolesSection searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
