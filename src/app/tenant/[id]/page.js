import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/pages/home/Nav";
import Footer from "@/components/pages/home/Footer";
import PropertyGallery from "@/components/pages/tenant/PropertyGallery";
import PropertyCard from "@/components/pages/tenant/PropertyCard";
import ViewingForm from "@/components/pages/tenant/ViewingForm";
import DistanceFromYou from "@/components/pages/tenant/DistanceFromYou";
import {
  ArrowLeftIcon,
  BathIcon,
  BedIcon,
  CheckIcon,
  MapPinIcon,
  PawIcon,
  RulerIcon,
  WhatsAppIcon,
} from "@/components/shared/icons";
import { getPropertyBySlug, listProperties } from "@/lib/properties";
import GoogleMap, { mapsQueryForProperty } from "@/components/shared/GoogleMap";

// DB-backed page: allow blocking prerender for known slugs (Cache Components).
export const instant = false;

export async function generateStaticParams() {
  try {
    const properties = await listProperties({ status: "all", limit: 200 });
    if (properties.length === 0) {
      // No properties yet (e.g. a fresh build environment). Cache Components
      // requires at least one param for build-time validation, so fall back to
      // a placeholder. The page renders a 404 for it via notFound() below.
      return [{ id: "__placeholder__" }];
    }
    return properties.map((p) => ({ id: p.id }));
  } catch {
    // Keep the buildable even if the DB is unreachable at build time.
    return [{ id: "__placeholder__" }];
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  let property = null;
  try {
    property = await getPropertyBySlug(id);
  } catch {
    property = null;
  }
  if (!property) return { title: "Property not found — Nestora" };
  return {
    title: `${property.name} — ${property.rent} | Nestora tenant viewing`,
    description: `${property.beds} bed ${property.type.toLowerCase()} at ${property.address}, ${property.city} for ${property.rent}. View photos, map and book a viewing.`,
  };
}

export default async function PropertyViewingPage({ params }) {
  const { id } = await params;
  const property = await getPropertyBySlug(id);
  if (!property) notFound();

  const all = await listProperties({ status: "all", limit: 200 });
  const similar = all
    .filter((p) => p.id !== property.id && (p.city === property.city || p.type === property.type))
    .slice(0, 3);

  const facts = [
    { label: "Type", value: property.type },
    { label: "Rent", value: property.rent },
    { label: "Deposit", value: property.deposit },
    { label: "Available", value: property.available },
    { label: "Living area", value: `${property.sqft.toLocaleString()} ft²` },
    { label: "Furnished", value: property.furnished ? "Yes" : "Unfurnished" },
    { label: "Pets", value: property.pets ? "Welcome" : "No pets" },
    {
      label: "Location",
      value: `${property.address}, ${property.city}`,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1 bg-slate-50 px-6 py-10">
        <div className="mx-auto max-w-6xl">
          <Link
            href="/tenant"
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 underline-offset-2 hover:underline"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to all properties
          </Link>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{property.name}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-slate-500">
                <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-500" />
                {property.address}, {property.city}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{property.rent}</p>
              <p className="text-sm text-slate-500">deposit {property.deposit}</p>
            </div>
          </div>

          <dl className="mt-5 flex flex-wrap gap-2">
            {[
              { icon: BedIcon, label: `${property.beds} bedrooms` },
              { icon: BathIcon, label: `${property.baths} bathrooms` },
              { icon: RulerIcon, label: `${property.sqft.toLocaleString()} ft²` },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
              >
                <Icon className="h-4 w-4 text-indigo-500" />
                {label}
              </span>
            ))}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                property.available === "Now"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${property.available === "Now" ? "bg-emerald-500" : "bg-slate-400"}`}
              />
              Available {property.available}
            </span>
            {property.pets && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700">
                <PawIcon className="h-4 w-4 text-indigo-500" />
                Pets welcome
              </span>
            )}
          </dl>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <PropertyGallery property={property} />

              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-semibold">About this home</h2>
                <p className="mt-3 leading-7 text-slate-600">{property.description}</p>

                <h3 className="mt-8 text-base font-semibold">Amenities</h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {property.amenities.map((a) => (
                    <li key={a} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {a}
                    </li>
                  ))}
                </ul>

                <h3 className="mt-8 text-base font-semibold">Property facts</h3>
                <dl className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                  {facts.map((f, i) => (
                    <div
                      key={f.label}
                      className={`flex items-center justify-between px-4 py-3 text-sm ${
                        i % 2 === 0 ? "bg-slate-50" : "bg-white"
                      }`}
                    >
                      <dt className="text-slate-500">{f.label}</dt>
                      <dd className="font-medium text-slate-900">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="p-6 pb-4 sm:px-8">
                  <h2 className="text-xl font-semibold">Where it is</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {property.address}, {property.city} — exact address, right on the map.
                  </p>
                </div>
                <GoogleMap
                  query={mapsQueryForProperty(property)}
                  zoom={15}
                  title={`Map showing ${property.name} at ${property.address}, ${property.city}`}
                  wrapperClassName="relative aspect-[16/9] w-full bg-slate-100"
                  showOpenLink
                />
                <div className="border-t border-slate-100 p-6 sm:px-8">
                  <DistanceFromYou property={property} />
                </div>
              </section>
            </div>

            <div className="space-y-6 lg:sticky lg:top-24">
              <Suspense
                fallback={
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Loading viewing form…
                  </div>
                }
              >
                <ViewingForm property={property} landlordPhone={property.landlordPhone} />
              </Suspense>
              {property.landlordPhone && (
                <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                    <WhatsAppIcon className="h-5 w-5 text-green-600" />
                    Contact landlord on WhatsApp
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Message the landlord of <span className="font-medium">{property.name}</span>
                    directly on WhatsApp at{" "}
                    <span className="font-medium text-slate-900">{property.landlordPhone}</span>.
                  </p>
                  <a
                    href={`https://wa.me/${property.landlordPhone.replace(/[^0-9+]/g, "").replace(/^\+/, "")}?text=${encodeURIComponent(`Hi, I'm interested in viewing ${property.name} at ${property.address}, ${property.city}.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-600"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Open WhatsApp chat
                  </a>
                </div>
              )}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-600">
                <h3 className="font-semibold text-slate-900">What happens next?</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5">
                  <li>We pass your request to the landlord with your preferred time.</li>
                  <li>You get an email confirmation with the meeting point.</li>
                  <li>Tour the home — if you love it, apply on the spot. No viewing fees, ever.</li>
                </ol>
              </div>
            </div>
          </div>

          {similar.length > 0 && (
            <section className="mt-16">
              <h2 className="text-2xl font-bold tracking-tight">Similar homes you may like</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {similar.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
