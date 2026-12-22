import { Suspense } from "react";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import { requireUser } from "@/lib/auth";
import { AppointmentsPage } from "./AppointmentsPage";

async function AppointmentsSection() {
  await requireUser("/landlord/dashboard");
  return <AppointmentsPage />;
}

export default function AppointmentsPageRoute() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-24" aria-label="Loading appointments">
              <div className="mx-auto max-w-6xl">
                <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200" />
              </div>
            </section>
          }
        >
          <AppointmentsSection />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}