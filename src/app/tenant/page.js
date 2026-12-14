import { Suspense } from "react";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import TenantExplorer from "@/components/pages/tenant/TenantExplorer";

export const metadata = {
  title: "View rental properties — Nestora for tenants",
  description:
    "Browse vacant homes on Nestora, see vacant properties near you on the map, shortlist your favourites and book a viewing in minutes.",
};

async function ExplorerSection({ searchParams }) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q : "";
  return <TenantExplorer initialQuery={initialQuery} />;
}

export default function TenantPage({ searchParams }) {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-8" aria-label="Loading properties">
              <div className="mx-auto max-w-6xl">
                <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
                  ))}
                </div>
              </div>
            </section>
          }
        >
          <ExplorerSection searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
