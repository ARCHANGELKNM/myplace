"use client";

import { useMemo, useState } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { CalendarIcon, CheckIcon } from "@/components/shared/icons";
import { TIME_SLOTS } from "@/lib/timeSlots";
import { getDisplayName } from "@/lib/userDisplay";
import { csrfFetch } from "@/lib/csrfFetch.js";

const timeSlots = TIME_SLOTS;

const inputClass =
  "w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none";

export default function ViewingForm({ property }) {
  const today = useMemo(() => new Date().toISOString().split("T")[0], []);
  const { user, isAuthenticated, isLoading } = useKindeBrowserClient();
  const [submitted, setSubmitted] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: timeSlots[0],
    message: "",
  });

  const [prefilledUserId, setPrefilledUserId] = useState(null);

  if (user && prefilledUserId !== user.id) {
    setPrefilledUserId(user.id);
    setForm((f) => ({
      ...f,
      name: f.name || getDisplayName(user),
      email: f.email || user.email || "",
    }));
  }

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await csrfFetch("/api/viewings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertySlug: property.id,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          date: form.date,
          time: form.time,
          message: form.message.trim() || null,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = payload.details?.[0]?.message;
        throw new Error(detail || payload.error || "Could not book this viewing. Please try again.");
      }
      setSubmitted({
        ...form,
        reference: payload.viewing?.reference ?? "",
      });
    } catch (err) {
      setSubmitError(err.message || "Could not book this viewing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    const prettyDate = new Date(`${submitted.date}T12:00:00`).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6" role="status">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white">
          <CheckIcon className="h-5 w-5" />
        </span>
        <h3 className="mt-4 text-lg font-semibold text-slate-900">Viewing requested</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Thanks, {submitted.name.split(" ")[0]}. Your viewing of{" "}
          <span className="font-medium text-slate-900">{property.name}</span> is requested for{" "}
          <span className="font-medium text-slate-900">
            {prettyDate} at {submitted.time}
          </span>
          . The landlord will confirm by email at {submitted.email} shortly.
        </p>
        <p className="mt-4 rounded-lg bg-white px-3 py-2 text-sm text-slate-600">
          Booking reference: <span className="font-mono font-semibold text-slate-900">{submitted.reference}</span>
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(null)}
          className="mt-4 text-sm font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          Book another time
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      aria-label={`Book a viewing of ${property.name}`}
    >
      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        <CalendarIcon className="h-5 w-5 text-indigo-600" />
        Book a viewing
      </h3>
      <p className="mt-1.5 text-sm text-slate-500">
        Free, no obligation. Pick a time — the landlord confirms by email.
      </p>
      {!isLoading &&
        (isAuthenticated && user ? (
          <p className="mt-2 text-xs leading-5 text-slate-500" role="status">
            Signed in as <span className="font-medium text-slate-700">{user.email}</span> — your
            name and email are pre-filled from your account.
          </p>
        ) : (
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Have an account?{" "}
            <LoginLink
              postLoginRedirectURL={`/tenant/${property.id}`}
              className="font-medium text-indigo-600 underline-offset-2 hover:underline"
            >
              Log in
            </LoginLink>{" "}
            to pre-fill your details, or{" "}
            <RegisterLink
              postLoginRedirectURL={`/tenant/${property.id}`}
              className="font-medium text-indigo-600 underline-offset-2 hover:underline"
            >
              create an account
            </RegisterLink>
            .
          </p>
        ))}

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Your name *
            </span>
            <input
              required
              value={form.name}
              onChange={update("name")}
              placeholder="Jordan Miller"
              autoComplete="name"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Phone
            </span>
            <input
              type="tel"
              value={form.phone}
              onChange={update("phone")}
              placeholder="(555) 010-2030"
              autoComplete="tel"
              className={inputClass}
            />
          </label>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Email *
          </span>
          <input
            required
            type="email"
            value={form.email}
            onChange={update("email")}
            placeholder="you@example.com"
            autoComplete="email"
            className={inputClass}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Preferred date *
            </span>
            <input
              required
              type="date"
              min={today}
              value={form.date}
              onChange={update("date")}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Time *
            </span>
            <select value={form.time} onChange={update("time")} className={inputClass}>
              {timeSlots.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Message to landlord
          </span>
          <textarea
            value={form.message}
            onChange={update("message")}
            rows={3}
            placeholder="Hi, we'd love to view this home. Two adults, one small dog, looking to move in next month…"
            className={inputClass}
          />
        </label>
      </div>

      {submitError && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Requesting…" : `Request this viewing — ${property.rent}`}
      </button>
      <p className="mt-3 text-center text-xs text-slate-400">
        No payment taken now. Deposit ({property.deposit}) is only due if you proceed.
      </p>
    </form>
  );
}
