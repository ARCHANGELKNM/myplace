import { Suspense } from "react";
import Link from "next/link";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "Your roles — Nestora",
  description: "Nestora accounts are both tenants and landlords.",
};

async function InfoSection() {
  const siteUrl = process.env.KINDE_SITE_URL ?? "";
  const user = await requireUser(`${siteUrl}/tenant`);

  return (
    <section className="bg-slate-50 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Your roles</h1>
        <p className="mt-2 text-slate-600" role="status">
          Signed in as <span className="font-medium text-slate-900">{user.email ?? user.id}</span>.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Tenant</h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
              Browse vacant properties on the map, shortlist favourites, and book viewings.
            </p>
            <Link
              href="/tenant"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Browse properties
            </Link>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Landlord</h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
              List your own vacant properties from the landlord dashboard — add complete info,
              photos, and map location for each one.
            </p>
            <a
              href="/landlord/dashboard"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Go to dashboard
            </a>
          </div>
        </div>

        <p className="mt-6 text-sm leading-6 text-slate-500">
          Nestora accounts are both tenants and landlords, so you can use either area without
          setup.
        </p>
      </div>
    </section>
  );
}

export default function OnboardingPage({ searchParams }) {
  void searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-16 sm:py-20" aria-label="Loading your roles">
              <div className="mx-auto max-w-3xl">
                <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-8 grid gap-6 sm:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
              </div>
            </section>
          }
        >
          <InfoSection />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
