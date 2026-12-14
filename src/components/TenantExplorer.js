"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { properties } from "@/data/properties";
import PropertyCard from "./PropertyCard";
import { useShortlist } from "./useShortlist";
import { HeartIcon, MapPinIcon, SearchIcon } from "./icons";

const types = ["All", ...new Set(properties.map((p) => p.type))];
const sortOptions = [
  { value: "featured", label: "Featured first" },
  { value: "rent-asc", label: "Rent: low to high" },
  { value: "rent-desc", label: "Rent: high to low" },
  { value: "beds-desc", label: "Most bedrooms" },
  { value: "sqft-desc", label: "Largest first" },
];

export default function TenantExplorer({ initialQuery = "" }) {
  const { ids: shortlistedIds } = useShortlist();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState("All");
  const [minBeds, setMinBeds] = useState(0);
  const [maxRent, setMaxRent] = useState(0);
  const [petsOnly, setPetsOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [sort, setSort] = useState("featured");
  const [activeId, setActiveId] = useState(properties[0].id);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = properties.filter((p) => {
      if (type !== "All" && p.type !== type) return false;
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
  }, [query, type, minBeds, maxRent, petsOnly, shortlistOnly, sort, shortlistedIds]);

  const active = results.find((p) => p.id === activeId) || results[0] || null;

  function clearFilters() {
    setQuery("");
    setType("All");
    setMinBeds(0);
    setMaxRent(0);
    setPetsOnly(false);
    setShortlistOnly(false);
    setSort("featured");
  }

  const hasFilters =
    query || type !== "All" || minBeds > 0 || maxRent > 0 || petsOnly || shortlistOnly;

  const selectClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none";

  return (
    <section className="bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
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
                {sortOptions.map((o) => (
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
          </div>
        </form>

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
                : "Try widening your price range, removing a bedroom minimum, or clearing the search."}
            </p>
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
                  onSelect={(prop) => setActiveId(prop.id)}
                />
              ))}
            </div>

            {/* Map panel */}
            <aside className="lg:sticky lg:top-24" aria-label="Map of selected property">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {active ? (
                  <>
                    <iframe
                      key={`${active.lat},${active.lng}`}
                      src={`https://maps.google.com/maps?q=${active.lat},${active.lng}&output=embed&z=14`}
                      title={`Map showing ${active.name}`}
                      className="aspect-[4/3] w-full border-0"
                      allowFullScreen
                      loading="lazy"
                    />
                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                        Now viewing on map
                      </p>
                      <h3 className="mt-1.5 font-semibold text-slate-900">{active.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-500" />
                        {active.address}, {active.city}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-lg font-bold text-slate-900">{active.rent}</span>
                        <Link
                          href={`/tenant/${active.id}`}
                          className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                        >
                          View &amp; book viewing
                        </Link>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-slate-400">
                        Click any property card to move the pin. Exact street address is shown
                        above — no hidden locations.
                      </p>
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
