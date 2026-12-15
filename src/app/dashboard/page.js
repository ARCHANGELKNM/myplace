import { Suspense } from "react";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import LandlordDashboard from "@/components/pages/landlord/LandlordDashboard";
import { requireRole } from "@/lib/auth";
import { LANDLORD_ROLES } from "@/lib/roles";

export const metadata = {
  title: "Landlord dashboard — Nestora",
  description:
    "Manage your vacant properties: add listings, see rent and vacancy at a glance.",
};

async function DashboardSection() {
  const { user, roleKeys } = await requireRole(LANDLORD_ROLES, "/landlord/dashboard");
  return <LandlordDashboard user={user} roleKeys={roleKeys} />;
}

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-24" aria-label="Loading dashboard">
              <div className="mx-auto max-w-6xl">
                <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
              </div>
            </section>
          }
        >
          <DashboardSection />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
