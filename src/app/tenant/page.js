import { Suspense } from "react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import TenantExplorer from "@/components/TenantExplorer";
import { CalendarIcon, HeartIcon, MapPinIcon } from "@/components/icons";
import { properties } from "@/data/properties";

export const metadata = {
  title: "View rental properties — Nestora for tenants",
  description:
    "Browse vacant homes on Nestora, see them on the map, shortlist your favourites and book a viewing in minutes.",
};

const steps = [
  {
    icon: MapPinIcon,
    title: "Browse & locate",
    text: "Search by city, rent and bedrooms. Every home is pinned on Google Maps with its exact address.",
  },
  {
    icon: HeartIcon,
    title: "Shortlist favourites",
    text: "Tap the heart to save homes to your shortlist, then compare them side by side before you book.",
  },
  {
    icon: CalendarIcon,
    title: "Book a viewing",
    text: "Pick a date and time on the property page. The landlord confirms — no phone tag, no hidden fees.",
  },
];

async function ExplorerSection({ searchParams }) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q : "";
  return <TenantExplorer initialQuery={initialQuery} />;
}

export default function TenantPage({ searchParams }) {
  const readyNow = properties.filter((p) => p.available === "Now").length;

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 left-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-6xl px-6 py-16 lg:py-20">
            <p className="rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {readyNow} homes available to view right now
            </p>
            <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
              Find a home.
              <span className="text-indigo-400"> Book your viewing.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-400">
              Every listing shows the exact address, rent, beds and baths upfront — and sits on
              the map, so you know the neighbourhood before you visit.
            </p>
          </div>
        </section>

        <Suspense
          fallback={
            <section className="bg-slate-50 px-6 py-12" aria-label="Loading properties">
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

        <section className="bg-white px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="rise mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
                For tenants
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                From browsing to viewing in three steps
              </h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <div key={s.title} className="rounded-2xl border border-slate-200 p-8">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">
                    <span className="mr-2 text-indigo-600">{i + 1}.</span>
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
