"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/shared/icons";
import GoogleMap from "@/components/shared/GoogleMap";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { useUserLocation } from "@/components/shared/useUserLocation";

const primaryClass =
  "inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200";
const secondaryClass =
  "inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10";

function DefaultCtas() {
  return (
    <>
      <Link href="/tenant" className={primaryClass}>
        Browse listings
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
      <Link href="/landlord/dashboard" className={secondaryClass}>
        List your property
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </>
  );
}

function AuthedCtas() {
  return (
    <>
      <Link href="/tenant" className={secondaryClass}>
        Browse listings
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
      <Link href="/landlord/dashboard" className={primaryClass}>
        Go to your dashboard
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </>
  );
}

export default function Hero() {
  const { isAuthenticated } = useKindeBrowserClient();
  const { location: userLocation, status: geoStatus } = useUserLocation({ autoLocate: true });

  return (
    <section className="relative overflow-hidden bg-slate-950 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute top-0 h-full w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />
      </div>
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <span className="rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Transparent, cheap plans from $19/mo
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
            List your vacant properties.
            <span className="text-indigo-400"> Find tenants easily.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
            Nestora helps landlords add complete info about their vacant
            properties, and shows them on Google Maps so tenants can locate
            and shortlist them — with transparent pricing that starts cheap.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            {isAuthenticated ? <AuthedCtas /> : <DefaultCtas />}
          </div>
          <dl className="mt-14 grid grid-cols-3 gap-6">
            <div>
              <dt className="text-2xl font-bold">12k+</dt>
              <dd className="mt-1 text-sm text-slate-400">properties listed</dd>
            </div>
            <div>
              <dt className="text-2xl font-bold">4.9/5</dt>
              <dd className="mt-1 text-sm text-slate-400">landlord rating</dd>
            </div>
            <div>
              <dt className="text-2xl font-bold">24/7</dt>
              <dd className="mt-1 text-sm text-slate-400">human support</dd>
            </div>
          </dl>
        </div>
        <div className="relative hidden lg:block">
          {geoStatus === "granted" && userLocation ? (
            <GoogleMap
              query={`${userLocation.lat},${userLocation.lng}`}
              zoom={13}
              title="Map centred on your current location"
              wrapperClassName="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl"
              showOpenLink
              openLinkLabel="Open my location in Google Maps"
            />
          ) : geoStatus === "denied" ? (
            <p className="mt-8 text-sm text-slate-400">
              Enable location permission to see homes near you.
            </p>
          ) : geoStatus === "unsupported" ? (
              <p className="mt-8 text-sm text-slate-400">
                This browser cannot share your location.
              </p>
          ) : (
            <p className="mt-8 text-sm text-slate-400">Locating you…</p>
          )}
        </div>
      </div>
    </section>
  );
}
