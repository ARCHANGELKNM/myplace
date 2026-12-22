"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink } from "@kinde-oss/kinde-auth-nextjs/components";
import PropertyCard from "@/components/pages/tenant/PropertyCard";
import { useShortlist } from "@/components/shared/useShortlist";
import { CloseIcon, SearchIcon } from "@/components/shared/icons";
import GoogleMap from "@/components/shared/GoogleMap";
import { csrfFetch } from "@/lib/csrfFetch.js";

const FILTERS_KEY = "nestora-tenant-filters";
const SEEN_KEY = "nestora-tenant-filters-seen";

function readSession(key, fallback) {
  if (typeof sessionStorage === "undefined") return fallback;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeSession(key, value) {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode) — in-memory state still works
  }
}

function readStoredFilters() {
  if (typeof sessionStorage === "undefined") return null;
  const stored = readSession(FILTERS_KEY, null);
  return stored && typeof stored === "object" ? stored : null;
}

export default function TenantExplorer({ initialQuery = "" }) {
  const { ids: shortlistedIds } = useShortlist();
  const { isAuthenticated, isLoading: authLoading } = useKindeBrowserClient();
  const [query, setQuery] = useState(() => readStoredFilters()?.query ?? initialQuery);
  const [type, setType] = useState(() => readStoredFilters()?.type ?? "All");
  const [city, setCity] = useState(() => readStoredFilters()?.city ?? "All");
  const [minBeds, setMinBeds] = useState(() => readStoredFilters()?.minBeds ?? 0);
  const [maxRent, setMaxRent] = useState(() => readStoredFilters()?.maxRent ?? 0);
  const [petsOnly, setPetsOnly] = useState(() => Boolean(readStoredFilters()?.petsOnly));
  const [shortlistOnly, setShortlistOnly] = useState(() => Boolean(readStoredFilters()?.shortlistOnly));
  const [sort, setSort] = useState(() => readStoredFilters()?.sort ?? "featured");
  const [dialogOpen, setDialogOpen] = useState(() => {
    if (typeof sessionStorage === "undefined") return false;
    return !readSession(SEEN_KEY, false);
  });
  const [dialogFilters, setDialogFilters] = useState(() => {
    if (typeof sessionStorage === "undefined") return null;
    if (readSession(SEEN_KEY, false)) return null;
    const stored = readStoredFilters();
    return {
      query: typeof stored?.query === "string" ? stored.query : initialQuery,
      type: stored?.type ?? "All",
      city: stored?.city ?? "All",
      minBeds: stored?.minBeds ?? 0,
      maxRent: stored?.maxRent ?? 0,
      petsOnly: Boolean(stored?.petsOnly),
      shortlistOnly: Boolean(stored?.shortlistOnly),
      sort: stored?.sort ?? "featured",
    };
  });
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeId, setActiveId] = useState(null);

  function openFilters() {
    setDialogFilters({ query, type, city, minBeds, maxRent, petsOnly, shortlistOnly, sort });
    setDialogOpen(true);
  }

  function closeFilters() {
    setDialogOpen(false);
    setDialogFilters(null);
    writeSession(SEEN_KEY, true);
  }

  function applyFilters() {
    if (!dialogFilters) return;
    setQuery(dialogFilters.query);
    setType(dialogFilters.type);
    setCity(dialogFilters.city);
    setMinBeds(dialogFilters.minBeds);
    setMaxRent(dialogFilters.maxRent);
    setPetsOnly(dialogFilters.petsOnly);
    setShortlistOnly(dialogFilters.shortlistOnly);
    setSort(dialogFilters.sort);
    writeSession(FILTERS_KEY, dialogFilters);
    closeFilters();
  }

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
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [query, type, city, minBeds, maxRent, petsOnly, shortlistOnly, sort, shortlistedIds, properties]);

  const active = results.find((p) => p.id === activeId) || results[0] || null;

  const mapCenter = active ? { lat: active.lat, lng: active.lng } : null;
  const mapZoom = 14;

  function handleSelect(prop) {
    setActiveId(prop.id);
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape" && dialogOpen) closeFilters();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogOpen]);

  function clearFilters() {
    setQuery("");
    setType("All");
    setCity("All");
    setMinBeds(0);
    setMaxRent(0);
    setPetsOnly(false);
    setShortlistOnly(false);
    setSort("featured");
    writeSession(FILTERS_KEY, null);
  }

  const hasFilters =
    query || type !== "All" || city !== "All" || minBeds > 0 || maxRent > 0 || petsOnly || shortlistOnly;

  const selectClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none";

  return (
    <>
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
            <span className="font-semibold text-slate-900">{results.length}</span> vacant now
          </p>
        </div>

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
            {type !== "All" && <span className="text-slate-600"> · {type}s</span>}
            {city !== "All" && <span className="text-slate-600"> · {city}</span>}
            {query.trim() && <span className="text-slate-600"> matching “{query.trim()}”</span>}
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

            {/* Map panel for the selected property */}
            <aside className="lg:sticky lg:top-24" aria-label="Selected property on the map">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {mapCenter ? (
                  <div className="relative aspect-[4/3] w-full bg-slate-100">
                    <GoogleMap
                      key={`${mapCenter.lat},${mapCenter.lng}-${mapZoom}`}
                      query={`${mapCenter.lat},${mapCenter.lng}`}
                      zoom={mapZoom}
                      title={`Map showing ${active?.name ?? "selected property"}`}
                      wrapperClassName="relative aspect-[4/3] w-full bg-slate-100"
                      showOpenLink
                      openLinkLabel="Open in Google Maps"
                    />
                  </div>
                ) : (
                  <p className="p-6 text-sm text-slate-500">No property selected.</p>
                )}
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
            </aside>
          </div>
        )}
      </div>
    </section>
    {dialogOpen && dialogFilters && (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-dialog-title"
      >
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
          onClick={closeFilters}
          aria-hidden="true"
        />
        <div className="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl m-6 flex flex-col max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 id="filter-dialog-title" className="text-lg font-semibold text-slate-900">
              Filter properties
            </h2>
            <button
              type="button"
              onClick={closeFilters}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
              aria-label="Close filters"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Search
              </span>
              <span className="relative block">
                <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={dialogFilters.query}
                  onChange={(e) => setDialogFilters((prev) => ({ ...prev, query: e.target.value }))}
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
                value={dialogFilters.city}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, city: e.target.value }))}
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
                value={dialogFilters.minBeds}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, minBeds: Number(e.target.value) }))}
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
                value={dialogFilters.maxRent}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, maxRent: Number(e.target.value) }))}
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
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Type
              </span>
              <div className="flex flex-wrap gap-2">
                {types.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDialogFilters((prev) => ({ ...prev, type: t }))}
                    aria-pressed={dialogFilters.type === t}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      dialogFilters.type === t
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                    }`}
                  >
                    {t === "All" ? "All homes" : `${t}s`}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={dialogFilters.petsOnly}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, petsOnly: e.target.checked }))}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              Pets OK only
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={dialogFilters.shortlistOnly}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, shortlistOnly: e.target.checked }))}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              Shortlisted only ({shortlistedIds.length})
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Sort by
              </span>
              <select
                value={dialogFilters.sort}
                onChange={(e) => setDialogFilters((prev) => ({ ...prev, sort: e.target.value }))}
                className={selectClass}
                aria-label="Sort results"
              >
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={closeFilters}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyFilters}
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    )}
    <button
      type="button"
      onClick={openFilters}
      className={`fixed bottom-6 right-6 z-[70] flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xl shadow-indigo-200 transition-all duration-200 transform hover:shadow-indigo-400 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
      aria-label="Open filters"
    >
      <SearchIcon className="h-4 w-4 shrink-0" />
      Filters
      {hasFilters && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm">
          {results.length}
        </span>
      )}
    </button>
    </>
  );
}
