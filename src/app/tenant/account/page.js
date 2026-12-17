import { Suspense } from "react";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import TenantAccount from "@/components/pages/tenant/TenantAccount";
import { requireUser } from "@/lib/auth";

export const metadata = {
  title: "My shortlist & viewings — Nestora",
  description: "Your shortlisted homes and viewing requests on Nestora.",
};

async function AccountSection() {
  const siteUrl = process.env.KINDE_SITE_URL ?? "";
  const user = await requireUser(`${siteUrl}/tenant/account`);
  return <TenantAccount user={user} />;
}

export default function TenantAccountPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-10" aria-label="Loading your account">
              <div className="mx-auto max-w-6xl">
                <div className="h-8 w-72 animate-pulse rounded-lg bg-slate-200" />
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
              </div>
            </section>
          }
        >
          <AccountSection />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
