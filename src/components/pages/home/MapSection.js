"use client";

import { useEffect, useRef, useState } from "react";
import { MapPinIcon, SearchIcon } from "@/components/shared/icons";
import GoogleMap from "@/components/shared/GoogleMap";
import { distanceMiles, formatDistance } from "@/components/shared/geo";
import { useUserLocation } from "@/components/shared/useUserLocation";
import { csrfFetch } from "@/lib/csrfFetch.js";

export default function MapSection() {
  const [properties, setProperties] = useState([]);
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(14);
  const [input, setInput] = useState("");
  const [activeId, setActiveId] = useState(null);
  const interactedRef = useRef(false);
  const { location: userLocation, status: geoStatus, locate, isLocating } =
    useUserLocation();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await csrfFetch("/api/properties?status=vacant&limit=24");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const list = data.properties ?? [];
        setProperties(list);
        if (list[0] && !interactedRef.current) {
          setQuery(`${list[0].lat},${list[0].lng}`);
          setActiveId(list[0].id);
        }
      } catch {
        // Map still renders; list stays empty.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (userLocation && !interactedRef.current) {
      setQuery(`${userLocation.lat},${userLocation.lng}`);
      setZoom(11);
      setActiveId(null);
    }
  }, [userLocation]);

  function locateProperty(p) {
    interactedRef.current = true;
    setQuery(`${p.lat},${p.lng}`);
    setZoom(14);
    setActiveId(p.id);
  }

  function search(e) {
    e.preventDefault();
    const q = input.trim();
    if (q) {
      interactedRef.current = true;
      setQuery(q);
      setZoom(14);
      setActiveId(null);
    }
  }

  function locateMe() {
    interactedRef.current = true;
    locate((coords) => {
      setQuery(`${coords.lat},${coords.lng}`);
      setZoom(11);
      setActiveId(null);
    });
  }

  return (
    <section id="map" className="scroll-mt-20 bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">Google Maps integration</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Find any property on Google Maps</h2>
          <p className="mt-4 text-slate-400">
            Search by city, tap “Near me” to centre the map on your current
            location, or click a property — the map moves to show
            exactly where it sits.
          </p>
          <form onSubmit={search} className="mt-8 flex gap-3">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search a city or address…"
                aria-label="Search a city or address"
                className="w-full rounded-full border border-white/15 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold transition-colors hover:bg-indigo-500"
            >
              Search
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={locateMe}
              disabled={isLocating}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <MapPinIcon className="h-4 w-4 text-indigo-300" />
              {isLocating ? "Locating…" : userLocation && activeId === null ? "Near me ✓" : "Near me"}
            </button>
            {geoStatus === "denied" && (
              <p className="text-xs text-slate-400" role="status">Location permission denied — showing sample properties instead.</p>
            )}
            {geoStatus === "unsupported" && (
              <p className="text-xs text-slate-400" role="status">This browser can’t share location.</p>
            )}
            {userLocation && (
              <p className="text-xs text-slate-400" role="status">Distances below are from your current location.</p>
            )}
          </div>
          <ul className="mt-10 space-y-3">
            {properties.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => locateProperty(p)}
                  aria-pressed={activeId === p.id}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    activeId === p.id
                      ? "border-indigo-400 bg-indigo-500/10"
                      : "border-white/10 bg-white/5 hover:border-white/25"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-400" />
                    {p.name}
                    {userLocation && (
                      <span className="ml-auto text-xs font-medium text-emerald-400">
                        {formatDistance(distanceMiles(userLocation, p))} away
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {p.address}, {p.city}
                  </span>
                  <span className="mt-1 block text-xs font-medium text-emerald-400">{p.rent}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3">
          <GoogleMap
            key={`${query}-${zoom}`}
            query={query}
            zoom={zoom}
            title={
              userLocation && activeId === null
                ? "Map centred on your current location"
                : "Google map showing the selected property"
            }
            wrapperClassName="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-900"
            showOpenLink
            openLinkLabel={userLocation && activeId === null ? "Open my location in Google Maps" : "Open in Google Maps"}
          />
        </div>
      </div>
    </section>
  );
}
