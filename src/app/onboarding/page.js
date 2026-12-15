import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import { getCurrentRoleKeys, requireUser } from "@/lib/auth";
import { INTENDED_ROLE_COOKIE, LANDLORD_ROLES, ROLE_KEYS, hasAnyRole, isSelfServeRole, roleLabel } from "@/lib/roles";
import { getDisplayName } from "@/lib/userDisplay";
import { chooseRole } from "./actions";

export const metadata = {
  title: "Set up your account — Nestora",
  description:
    "Choose how you'll use Nestora: browse and book viewings as a tenant, or list your own properties as a landlord.",
};

async function OnboardingSection({ searchParams }) {
  const params = await searchParams;
  const nextParam = params?.next;
  const next =
    typeof nextParam === "string" && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/landlord/dashboard";

  const siteUrl = process.env.KINDE_SITE_URL ?? "";
  const user = await requireUser(`${siteUrl}/onboarding`);
  const roleKeys = await getCurrentRoleKeys();

  if (hasAnyRole(roleKeys, LANDLORD_ROLES)) {
    redirect(next);
  }

  const isTenant = roleKeys.includes(ROLE_KEYS.TENANT);
  const intendedRaw = (await cookies()).get(INTENDED_ROLE_COOKIE)?.value;
  const intendedRole = isSelfServeRole(intendedRaw) ? intendedRaw : null;

  return (
    <section className="bg-slate-50 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">How will you use Nestora?</h1>
        <p className="mt-2 text-slate-600" role="status">
          Signed in as <span className="font-medium text-slate-900">{getDisplayName(user)}</span>
          {user.email ? <> ({user.email})</> : null}. Pick the role that fits you — you can
          switch later.
        </p>

        {intendedRole && (
          <p className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800" role="status">
            You created your account as a <strong>{roleLabel(intendedRole).toLowerCase()}</strong> —
            confirm that below to finish setting up.
          </p>
        )}

        {isTenant && (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            You currently have the <strong>tenant</strong> role. Choosing landlord below also
            unlocks the dashboard for listing your own properties.
          </p>
        )}

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <form
            action={chooseRole}
            className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${
              intendedRole === ROLE_KEYS.TENANT ? "ring-2 ring-indigo-500" : ""
            }`}
          >
            <input type="hidden" name="role" value={ROLE_KEYS.TENANT} />
            <input type="hidden" name="next" value={next} />
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              I&apos;m a tenant
              {intendedRole === ROLE_KEYS.TENANT && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Chosen at sign-up
                </span>
              )}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
              Browse vacant properties on the map, shortlist favourites, and book viewings.
              Browsing is open to everyone — your tenant role keeps your shortlist and booking
              details tied to your account on this device.
            </p>
            <button
              type="submit"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Continue as tenant
            </button>
          </form>

          <form
            action={chooseRole}
            className={`flex flex-col rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm ${
              intendedRole === ROLE_KEYS.LANDLORD ? "ring-2 ring-indigo-500" : ""
            }`}
          >
            <input type="hidden" name="role" value={ROLE_KEYS.LANDLORD} />
            <input type="hidden" name="next" value={next} />
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              I&apos;m a landlord
              {intendedRole === ROLE_KEYS.LANDLORD && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Chosen at sign-up
                </span>
              )}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
              List your own vacant properties from the landlord dashboard — add complete info,
              photos, and map location for each one. No company or admin approval needed: this
              unlocks your dashboard right away.
            </p>
            <button
              type="submit"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Continue as landlord
            </button>
          </form>
        </div>

        <p className="mt-6 text-sm text-slate-500">
          {roleKeys.length > 0 ? (
            <>
              Current role{roleKeys.length === 1 ? "" : "s"}:{" "}
              {roleKeys.map((key) => roleLabel(key)).join(", ")}.
            </>
          ) : (
            "No role chosen yet."
          )}{" "}
          Your choice is remembered on this browser, and a role assigned in Kinde is honored too.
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
            <section className="bg-slate-50 px-6 py-16 sm:py-20" aria-label="Loading account setup">
              <div className="mx-auto max-w-3xl">
                <div className="h-10 w-72 animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
              </div>
            </section>
          }
        >
          <OnboardingSection searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
