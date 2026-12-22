"use client";

import Link from "next/link";
import { WhatsAppIcon } from "@/components/shared/icons";
import { useToast } from "@/components/shared/ToastContext";
import { useEffect, useState } from "react";
import { landlordConfirmationMessage, whatsappUrl } from "@/lib/whatsapp.js";
import { csrfFetch } from "@/lib/csrfFetch.js";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";

async function apiJson(url, options) {
  const res = await csrfFetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = payload.details?.[0]
      ? `${payload.details[0].path}: ${payload.details[0].message}`
      : payload.error;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return payload;
}

export function AppointmentsPage() {
  const { user } = useKindeBrowserClient();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);
  const { showError, showSuccess } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiJson("/api/viewings?scope=received");
        if (!cancelled) setAppointments(data.viewings ?? []);
      } catch (err) {
        if (!cancelled) showError(err.message || "Could not load appointments.");
      } finally {
        if (!cancelled) setLoading(false);
      }
      try {
        const data = await apiJson("/api/me");
        if (!cancelled && data.user) setWhatsappPhone(data.user.whatsappPhone ?? "");
      } catch {
        // Non-fatal; WhatsApp settings load independently.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const pendingCount = appointments.filter((a) => a.status === "pending").length;
  const confirmedCount = appointments.filter((a) => a.status === "confirmed").length;
  const cancelledCount = appointments.filter((a) => a.status === "cancelled").length;

  async function respond(id, status) {
    try {
      await apiJson(`/api/viewings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a)),
      );
      showSuccess(`Viewing ${status} successfully.`);
    } catch (err) {
      showError(err.message || "Could not update that appointment.");
    }
  }

  async function saveWhatsApp() {
    setSavingWhatsApp(true);
    try {
      const data = await apiJson("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ whatsappPhone: whatsappPhone.trim() || null }),
      });
      setWhatsappPhone(data.user.whatsappPhone ?? "");
      showSuccess("WhatsApp number saved.");
    } catch (err) {
      showError(err.message || "Could not save WhatsApp number.");
    } finally {
      setSavingWhatsApp(false);
    }
  }

  function whatsAppLink(v) {
    if (!v.contactPhone) return null;
    return whatsappUrl(
      v.contactPhone,
      landlordConfirmationMessage({
        propertyName: v.propertyName ?? "Property",
        address: "",
        city: "",
        date: v.requestedDate,
        time: v.requestedTime,
        reference: v.reference,
      }),
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
        <main className="flex-1 bg-slate-50 px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <main className="flex-1 bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Viewing appointments
              </h1>
              <p className="mt-1.5 text-sm text-slate-500" role="status">
                Manage viewing requests for your properties. Confirm, cancel, or
                message tenants on WhatsApp.
              </p>
            </div>
            {user && (
              <Link
                href="/landlord/dashboard"
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                Back to dashboard
              </Link>
            )}
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Pending</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-amber-700">{pendingCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Confirmed</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-emerald-700">{confirmedCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Cancelled</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-700">{cancelledCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{appointments.length}</p>
            </div>
          </div>

          {appointments.length === 0 ? (
            <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <p className="text-sm text-slate-500">
                No viewing appointments yet. When a tenant books a viewing, it
                will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-14">
              <h2 className="text-lg font-semibold text-slate-900 mb-6">All appointments</h2>
              <ul className="space-y-3">
                {appointments.map((v) => (
                  <li
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {v.propertyName ?? "Property"}{" "}
                        <span
                          className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            v.status === "confirmed"
                              ? "bg-emerald-50 text-emerald-700"
                              : v.status === "cancelled"
                                ? "bg-slate-100 text-slate-600"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {v.status}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {v.contactName} · {v.contactEmail}
                        {v.contactPhone ? ` · ${v.contactPhone}` : ""} ·{" "}
                        {new Date(`${v.requestedDate}T12:00:00`).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        at {v.requestedTime}
                      </p>
                      {v.message && <p className="mt-1 text-xs text-slate-600">“{v.message}”</p>}
                      <p className="mt-1 text-[11px] text-slate-400">Ref {v.reference}</p>
                    </div>
                    <div className="flex gap-2">
                      {v.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const link = whatsAppLink(v);
                              if (link) window.open(link, "_blank");
                            }}
                            className="rounded-full bg-green-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-600"
                          >
                            <WhatsAppIcon className="h-3 w-3 shrink-0" />
                            WhatsApp
                          </button>
                          <button
                            type="button"
                            onClick={() => respond(v.id, "confirmed")}
                            className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => respond(v.id, "cancelled")}
                            className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {v.status !== "pending" && (
                        <button
                          type="button"
                          onClick={() => {
                            const link = whatsAppLink(v);
                            if (link) window.open(link, "_blank");
                          }}
                          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                        >
                          {v.contactPhone ? "WhatsApp" : "No phone"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900">WhatsApp contact</h2>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="mt-1 text-sm text-slate-500">
              Tenants will message you on WhatsApp using this number when they
              book a viewing of your properties.
            </p>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Your WhatsApp number
                </span>
                <input
                  type="tel"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder="+27 82 123 4567"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </label>
              <button
                type="button"
                onClick={saveWhatsApp}
                disabled={savingWhatsApp}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingWhatsApp ? "Saving…" : "Save WhatsApp number"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}