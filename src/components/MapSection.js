"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPinIcon, SearchIcon } from "./icons";
import { properties } from "@/data/properties";

export default function MapSection() {
  const [query, setQuery] = useState(`${properties[0].lat},${properties[0].lng}`);
  const [input, setInput] = useState("");
  const [activeId, setActiveId] = useState(properties[0].id);

  function locate(p) {
    setQuery(`${p.lat},${p.lng}`);
    setActiveId(p.id);
  }

  function search(e) {
    e.preventDefault();
    const q = input.trim();
    if (q) setQuery(q);
  }

  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=14`;

  return (
    <section id="map" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">Google Maps integration</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Find any property on Google Maps</h2>
          <p className="mt-4 text-slate-400">
            Search by city or click a sample property below — the map moves to
            show exactly where your vacant property sits.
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
          <ul className="mt-10 space-y-3">
            {properties.slice(0, 4).map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => locate(p)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    activeId === p.id
                      ? "border-indigo-400 bg-indigo-500/10"
                      : "border-white/10 bg-white/5 hover:border-white/25"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-400" />
                    {p.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {p.address}, {p.city}
                  </span>
                  <span className="mt-1 block text-xs font-medium text-emerald-400">{p.rent}</span>
                </button>
                <Link
                  href={`/tenant/${p.id}`}
                  className="mt-1.5 inline-block pl-1 text-xs font-semibold text-indigo-300 underline-offset-2 hover:text-indigo-200 hover:underline"
                >
                  View photos &amp; book a viewing →
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
            <iframe
              src={mapSrc}
              title="Google map showing the selected property"
              className="absolute inset-0 h-full w-full border-0"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
