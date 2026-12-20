"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PropertyCard from "@/components/pages/tenant/PropertyCard";
import { CalendarIcon } from "@/components/shared/icons";
import { csrfFetch } from "@/lib/csrfFetch.js";

function statusClass(status) {
  if (status === "confirmed") return "bg-emerald-50 text-emerald-700";
  if (status === "cancelled") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export default function TenantAccount({ user }) {
  const [slugs, setSlugs] = useState([]);
  const [properties, setProperties] = useState([]);
  const [viewings, setViewings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [shortlistRes, propertiesRes, viewingsRes] = await Promise.all([
          csrfFetch("/api/shortlist"),
          csrfFetch("/api/properties?status=all&limit=100"),
          csrfFetch("/api/viewings?scope=sent"),
        ]);
        if (!shortlistRes.ok || !propertiesRes.ok || !viewingsRes.ok) {
          throw new Error("Could not load your account data. Please try again.");
        }
        const [shortlistData, propertiesData, viewingsData] = await Promise.all([
          shortlistRes.json(),
          propertiesRes.json(),
          viewingsRes.json(),
        ]);
        if (cancelled) return;
        setSlugs(shortlistData.slugs ?? []);
        setProperties(propertiesData.properties ?? []);
        setViewings(viewingsData.viewings ?? []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load your account data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function cancelViewing(id) {
    const prev = viewings;
    setViewings((cur) => cur.map((v) => (v.id === id ? { ...v, status: "cancelled" } : v)));
    try {
      const res = await csrfFetch(`/api/viewings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (!res.ok) throw new Error("Could not cancel that viewing.");
    } catch (err) {
      setViewings(prev);
      setError(err.message || "Could not cancel that viewing.");
    }
  }

  const shortlisted = properties.filter((p) => slugs.includes(p.id));

  return (
    <section className="bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My shortlist &amp; viewings</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Signed in as <span className="font-medium text-slate-700">{user.email}</span>
        </p>

        {error && (
          <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {loading && (
          <p className="mt-8 text-sm text-slate-500" role="status">
            Loading your shortlist and viewings…
          </p>
        )}

        {!loading && (
          <>
            <h2 className="mt-10 text-lg font-semibold text-slate-900">
              Shortlisted homes ({shortlisted.length})
            </h2>
            {shortlisted.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Your shortlist is empty.{" "}
                <Link href="/tenant" className="font-medium text-indigo-600 underline-offset-2 hover:underline">
                  Browse properties
                </Link>{" "}
                and tap the heart on a home to save it here.
              </p>
            ) : (
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {shortlisted.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}

            <h2 className="mt-12 flex items-center gap-2 text-lg font-semibold text-slate-900">
              <CalendarIcon className="h-5 w-5 text-indigo-600" />
              My viewing requests ({viewings.length})
            </h2>
            {viewings.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                You have not requested any viewings yet. Open a property and use the viewing form to book one.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {viewings.map((v) => (
                  <li
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {v.propertySlug ? (
                          <Link href={`/tenant/${v.propertySlug}`} className="hover:text-indigo-700">
                            {v.propertyName ?? "Property"}
                          </Link>
                        ) : (
                          (v.propertyName ?? "Property")
                        )}{" "}
                        <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass(v.status)}`}>
                          {v.status}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(`${v.requestedDate}T12:00:00`).toLocaleDateString("en-US", {
                          weekday: "long",
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        at {v.requestedTime}
                      </p>
                      {v.message && <p className="mt-1 text-xs text-slate-600">“{v.message}”</p>}
                      <p className="mt-1 text-[11px] text-slate-400">Ref {v.reference}</p>
                    </div>
                    {v.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => cancelViewing(v.id)}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                      >
                        Cancel request
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}
