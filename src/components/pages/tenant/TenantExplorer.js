"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import PropertyCard from "@/components/pages/tenant/PropertyCard";
import { useShortlist } from "@/components/shared/useShortlist";
import { HeartIcon, MapPinIcon, SearchIcon } from "@/components/shared/icons";
import GoogleMap from "@/components/shared/GoogleMap";
import { distanceMiles, formatDistance, withinRadiusKm, DEFAULT_RADIUS_KM } from "@/components/shared/geo";
import { useUserLocation } from "@/components/shared/useUserLocation";
import { csrfFetch } from "@/lib/csrfFetch.js";

export default function TenantExplorer({ initialQuery = "" }) {
  const { ids: shortlistedIds } = useShortlist();
  const { isAuthenticated, isLoading: authLoading } = useKindeBrowserClient();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState("All");
  const [city, setCity] = useState("");
  const [minBeds, setMinBeds] = useState(0);
  const [maxRent, setMaxRent] = useState(0);
  const [petsOnly, setPetsOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [sort, setSort] = useState("featured");
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [centerOverride, setCenterOverride] = useState(null);
  const { location: userLocation, status: geoStatus, locate: locateDevice } =
    useUserLocation();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await csrfFetch("/api/properties?status=vacant&limit=100");
        if (!res.ok) throw new Error(`Failed to load properties (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        setProperties(data.properties ?? []);
        setActiveId((prev) => prev ?? data.properties?.[0]?.id ?? null);
      } catch (err) {
        if (!cancelled) setLoadError(err.message || "Could not load properties.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const types = ["All", ...new Set(properties.map((p) => p.type))];
  const cities = ["All", ...Array.from(new Set(properties.map((p) => p.city))).sort()];
  const sortOptions = [
    { value: "featured", label: "Featured first" },
    { value: "rent-asc", label: "Rent: low to high" },
    { value: "rent-desc", label: "Rent: high to low" },
    { value: "beds-desc", label: "Most bedrooms" },
    { value: "sqft-desc", label: "Largest first" },
  ];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = properties.filter((p) => {
      if (type !== "All" && p.type !== type) return false;
      if (city !== "All" && p.city !== city) return false;
      if (p.beds < minBeds) return false;
      if (maxRent > 0 && p.monthlyRent > maxRent) return false;
      if (petsOnly && !p.pets) return false;
      if (shortlistOnly && !shortlistedIds.includes(p.id)) return false;
      if (nearbyOnly && userLocation && !withinRadiusKm(userLocation, p, radiusKm)) return false;
      if (q) {
        const haystack = `${p.name} ${p.address} ${p.city} ${p.type}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sort) {
      case "rent-asc":
        sorted.sort((a, b) => a.monthlyRent - b.monthlyRent);
        break;
      case "rent-desc":
        sorted.sort((a, b) => b.monthlyRent - a.monthlyRent);
        break;
      case "beds-desc":
        sorted.sort((a, b) => b.beds - a.beds || a.monthlyRent - b.monthlyRent);
        break;
      case "sqft-desc":
        sorted.sort((a, b) => b.sqft - a.sqft);
        break;
      case "distance":
        if (userLocation) {
          sorted.sort((a, b) => distanceMiles(userLocation, a) - distanceMiles(userLocation, b));
        }
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [query, type, city, minBeds, maxRent, petsOnly, shortlistOnly, nearbyOnly, radiusKm, sort, shortlistedIds, userLocation, properties]);

  const active = results.find((p) => p.id === activeId) || results[0] || null;

  const mapOrigin = useMemo(
    () => userLocation || (active ? { lat: active.lat, lng: active.lng } : null),
    [userLocation, active]
  );
  const mapCenter = centerOverride || mapOrigin;
  const mapZoom = centerOverride || !userLocation ? 14 : 11;

  const nearbyVacant = useMemo(() => {
    if (!mapOrigin) return [];
    return properties
      .filter((p) => !p.status || p.status === "vacant")
      .map((p) => ({ property: p, distance: distanceMiles(mapOrigin, p) }))
      .sort((a, b) => a.distance - b.distance);
  }, [mapOrigin, properties]);

  function locateMe() {
    locateDevice(() => {
      setCenterOverride(null);
      setSort("distance");
    });
  }

  function handleSelect(prop) {
    setActiveId(prop.id);
    if (userLocation) setCenterOverride({ lat: prop.lat, lng: prop.lng });
  }

  function clearFilters() {
    setQuery("");
    setType("All");
    setCity("");
    setMinBeds(0);
    setMaxRent(0);
    setPetsOnly(false);
    setShortlistOnly(false);
    setNearbyOnly(false);
    setRadiusKm(DEFAULT_RADIUS_KM);
    setSort("featured");
  }

  const hasFilters =
    query || type !== "All" || city !== "All" || minBeds > 0 || maxRent > 0 || petsOnly || shortlistOnly || nearbyOnly;

  const selectClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none";

  return (
    <section className="bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vacant properties to view</h1>
            <p className="mt-1 text-sm text-slate-500">
              Exact addresses and distance on the map — shortlist a home, then book a viewing.
            </p>
          </div>
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">{nearbyVacant.length}</span> vacant now
          </p>
        </div>

        {/* Filters */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          aria-label="Search and filter properties"
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="block lg:col-span-1">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Search
              </span>
              <span className="relative block">
                <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="City, street or name…"
                  aria-label="Search by city, address or property name"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-400 focus:outline-none"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                City
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={selectClass}
                aria-label="Filter by city"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Min bedrooms
              </span>
              <select
                value={minBeds}
                onChange={(e) => setMinBeds(Number(e.target.value))}
                className={selectClass}
                aria-label="Minimum bedrooms"
              >
                <option value={0}>Any</option>
                <option value={1}>1+</option>
                <option value={2}>2+</option>
                <option value={3}>3+</option>
                <option value={4}>4+</option>
                <option value={5}>5+</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Max rent
              </span>
              <select
                value={maxRent}
                onChange={(e) => setMaxRent(Number(e.target.value))}
                className={selectClass}
                aria-label="Maximum rent per month"
              >
                <option value={0}>Any price</option>
                <option value={1500}>Up to $1,500</option>
                <option value={2000}>Up to $2,000</option>
                <option value={2500}>Up to $2,500</option>
                <option value={3000}>Up to $3,000</option>
                <option value={6000}>Up to $6,000</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Sort by
              </span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className={selectClass}
                aria-label="Sort results"
              >
                {(userLocation
                  ? [{ value: "distance", label: "Nearest to me" }, ...sortOptions]
                  : sortOptions
                ).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {types.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                aria-pressed={type === t}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  type === t
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {t === "All" ? "All homes" : `${t}s`}
              </button>
            ))}
            <label className="ml-2 inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={petsOnly}
                onChange={(e) => setPetsOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              Pets OK only
            </label>
            <button
              type="button"
              onClick={() => setShortlistOnly((v) => !v)}
              aria-pressed={shortlistOnly}
              className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                shortlistOnly
                  ? "bg-rose-500 text-white"
                  : "border border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-600"
              }`}
            >
              <HeartIcon className="h-4 w-4" filled={shortlistOnly} />
              Shortlisted ({shortlistedIds.length})
            </button>
            {userLocation && (
              <button
                type="button"
                onClick={() => setNearbyOnly((v) => !v)}
                aria-pressed={nearbyOnly}
                className={`ml-2 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  nearbyOnly
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                <MapPinIcon className="h-4 w-4" />
                Near me (≤ {radiusKm} km)
              </button>
            )}
            {!authLoading && isAuthenticated && (
              <span className="text-xs text-slate-400">Saved to your account on this device</span>
            )}
          </div>
        </form>

        {loading && (
          <p className="mt-8 text-sm text-slate-500" role="status">
            Loading properties…
          </p>
        )}
        {loadError && (
          <p className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {loadError} Please try refreshing the page.
          </p>
        )}

        {/* Results header */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <p className="text-sm text-slate-600" role="status">
            <span className="font-semibold text-slate-900">{results.length}</span>{" "}
            {results.length === 1 ? "property" : "properties"} found
            {type !== "All" && <> · {type}s</>}
            {query.trim() && <> matching “{query.trim()}”</>}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-medium text-indigo-600 underline-offset-2 hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-lg font-semibold text-slate-900">No properties match those filters</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {shortlistOnly && shortlistedIds.length === 0
                ? "Tap the heart on any property to shortlist it here for your viewing shortlist."
                : nearbyOnly
                  ? `No properties within ${radiusKm} km of you. Try increasing the radius or clearing filters.`
                  : "Try widening your price range, removing a bedroom minimum, or clearing the search."}
            </p>
            {!authLoading && !isAuthenticated && (
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                <LoginLink
                  postLoginRedirectURL="/tenant"
                  className="font-medium text-indigo-600 underline-offset-2 hover:underline"
                >
                  Log in
                </LoginLink>{" "}
                and your shortlist is kept separate per account on this device.
              </p>
            )}
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-3">
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-2">
              {results.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  selected={active?.id === p.id}
                  onSelect={handleSelect}
                />
              ))}
            </div>

            {/* Nearby vacant properties map panel */}
            <aside className="lg:sticky lg:top-24" aria-label="Vacant properties near you">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {mapCenter ? (
                  <>
                    <GoogleMap
                      key={`${mapCenter.lat},${mapCenter.lng}-${mapZoom}`}
                      query={`${mapCenter.lat},${mapCenter.lng}`}
                      zoom={mapZoom}
                      title={
                        userLocation && !centerOverride
                          ? "Map centred on your location"
                          : `Map showing ${active?.name ?? "selected property"}`
                      }
                      wrapperClassName="relative aspect-[4/3] w-full bg-slate-100"
                      showOpenLink
                      openLinkLabel={userLocation && !centerOverride ? "Open my location in Google Maps" : "Open in Google Maps"}
                    />
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                          {userLocation ? "Vacant near you" : "Vacant nearby"}
                        </p>
                        <button
                          type="button"
                          onClick={locateMe}
                          disabled={geoStatus === "locating"}
                          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
                        >
                          <MapPinIcon className="h-3.5 w-3.5" />
                          {geoStatus === "locating"
                            ? "Locating…"
                            : userLocation && !centerOverride
                              ? "Near me ✓"
                              : "Near me"}
                        </button>
                      </div>

                      <p className="mt-2 text-xs leading-5 text-slate-500" role="status">
                        {geoStatus === "denied" &&
                          "Location permission denied — distances are from the selected property instead."}
                        {geoStatus === "unsupported" &&
                          "This browser can't share location — distances are from the selected property instead."}
                        {userLocation &&
                          (centerOverride
                            ? "Showing the selected home. Tap “Near me” to recenter on you."
                            : "Sorted by straight-line distance from you. Tap a home to pin it on the map.")}
                        {!userLocation && geoStatus !== "denied" && geoStatus !== "unsupported" &&
                          `Nearest vacant homes to ${active ? active.name : "your selection"}. Tap “Near me” to sort by your location.`}
                      </p>

                      <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                        {nearbyVacant.map(({ property: p, distance }) => (
                          <li key={p.id}>
                            <button
                              type="button"
                              onClick={() => handleSelect(p)}
                              aria-pressed={active?.id === p.id}
                              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                                active?.id === p.id
                                  ? "border-indigo-500 bg-indigo-50/60"
                                  : "border-slate-200 hover:border-indigo-300"
                              }`}
                            >
                              <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-500" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-slate-900">
                                  {p.name}
                                </span>
                                <span className="block text-xs text-slate-500">
                                  {p.address}, {p.city}
                                </span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block text-sm font-bold text-slate-900">{p.rent}</span>
                                <span className="block text-xs font-medium text-emerald-600">
                                  {formatDistance(distance)}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>

                      {active && (
                        <div className="mt-5 border-t border-slate-100 pt-4">
                          <h3 className="font-semibold text-slate-900">{active.name}</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            Available {active.available} · {active.beds} bd · {active.baths} ba
                          </p>
                          <Link
                            href={`/tenant/${active.id}`}
                            className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                          >
                            View &amp; book viewing — {active.rent}
                          </Link>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="p-6 text-sm text-slate-500">No property selected.</p>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
