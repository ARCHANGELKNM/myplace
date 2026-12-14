"use client";

import { useState } from "react";
import {
  BathIcon,
  BedIcon,
  CloseIcon,
  MapPinIcon,
} from "./icons";
import { properties as initialProperties } from "@/data/properties";

const PROPERTY_TYPES = ["Villa", "Loft", "House", "Apartment"];

function toMonthlyRent(p) {
  if (typeof p.monthlyRent === "number") return p.monthlyRent;
  const match = String(p.rent ?? "").match(/\$([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, "")) : 0;
}

function formatMoney(n) {
  return `$${Math.round(n).toLocaleString()}`;
}

function formatRent(n) {
  return `${formatMoney(n)}/mo`;
}

function propertyId(name, count) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || `property-${count + 1}`;
}

export default function LandlordDashboard() {
  const [list, setList] = useState(initialProperties);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [type, setType] = useState(PROPERTY_TYPES[0]);
  const [rent, setRent] = useState("");
  const [beds, setBeds] = useState("");
  const [baths, setBaths] = useState("");
  const [error, setError] = useState("");

  const totalMonthlyRent = list.reduce((sum, p) => sum + toMonthlyRent(p), 0);
  const averageMonthlyRent = list.length ? totalMonthlyRent / list.length : 0;
  const vacantCount = list.filter((p) => p.status === "vacant").length;

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !city.trim()) {
      setError("Name, address and city are required.");
      return;
    }
    const monthlyRent = Number(rent);
    if (!rent.trim() || Number.isNaN(monthlyRent) || monthlyRent <= 0) {
      setError("Enter a monthly rent greater than $0.");
      return;
    }
    const newProperty = {
      id: propertyId(name, list.length),
      name: name.trim(),
      address: address.trim(),
      city: city.trim(),
      type,
      rent: formatRent(monthlyRent),
      monthlyRent,
      beds: Number(beds) || 0,
      baths: Number(baths) || 0,
      status: "vacant",
    };
    setList((prev) => [...prev, newProperty]);
    setName("");
    setAddress("");
    setCity("");
    setType(PROPERTY_TYPES[0]);
    setRent("");
    setBeds("");
    setBaths("");
    setError("");
  }

  function removeProperty(id) {
    setList((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <section className="bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="rise mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Landlord dashboard</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Manage your vacant properties</h1>
          <p className="mt-4 text-lg text-slate-600">
            Add complete info about each vacant property — address, rent, beds and baths — in one place.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total properties</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{list.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total monthly rent</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{formatMoney(totalMonthlyRent)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Average monthly rent</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{list.length ? formatMoney(averageMonthlyRent) : "$0"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Vacant listings</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{vacantCount}</p>
          </div>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Your properties</h2>
            </div>
            <ul className="mt-4 space-y-4">
              {list.length === 0 && (
                <li className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No properties yet. Add your first vacant property.
                </li>
              )}
              {list.map((p) => (
                <li key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{p.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPinIcon className="h-4 w-4 shrink-0" />
                        {p.address}, {p.city}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{p.type}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">{p.rent}</span>
                    <span className="flex items-center gap-1.5">
                      <BedIcon className="h-4 w-4 text-slate-400" />
                      {p.beds} beds
                    </span>
                    <span className="flex items-center gap-1.5">
                      <BathIcon className="h-4 w-4 text-slate-400" />
                      {p.baths} baths
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        p.status === "vacant"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.status === "vacant" ? "Vacant" : "Occupied"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeProperty(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Add a property</h2>
              <p className="mt-1 text-sm text-slate-500">List a vacant property so tenants can find it on the map.</p>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="property-name" className="block text-sm font-medium text-slate-700">Name</label>
                  <input
                    id="property-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sunset Boulevard Villa"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="property-address" className="block text-sm font-medium text-slate-700">Address</label>
                  <input
                    id="property-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="128 Sunset Blvd"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="property-city" className="block text-sm font-medium text-slate-700">City</label>
                  <input
                    id="property-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="New York, NY"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="property-type" className="block text-sm font-medium text-slate-700">Type</label>
                  <select
                    id="property-type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="property-rent" className="block text-sm font-medium text-slate-700">Monthly rent (USD)</label>
                  <input
                    id="property-rent"
                    type="number"
                    min="0"
                    step="1"
                    value={rent}
                    onChange={(e) => setRent(e.target.value)}
                    placeholder="5400"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="property-beds" className="block text-sm font-medium text-slate-700">Beds</label>
                    <input
                      id="property-beds"
                      type="number"
                      min="0"
                      step="1"
                      value={beds}
                      onChange={(e) => setBeds(e.target.value)}
                      placeholder="3"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="property-baths" className="block text-sm font-medium text-slate-700">Baths</label>
                    <input
                      id="property-baths"
                      type="number"
                      min="0"
                      step="1"
                      value={baths}
                      onChange={(e) => setBaths(e.target.value)}
                      placeholder="2"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
                )}
                <button
                  type="submit"
                  className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  Add property
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
