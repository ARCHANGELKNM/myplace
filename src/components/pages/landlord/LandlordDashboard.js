"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import {
  BathIcon,
  BedIcon,
  CloseIcon,
  MapPinIcon,
  WhatsAppIcon,
} from "@/components/shared/icons";
import GoogleMap, {
  googleMapsSearchUrl,
  mapsQueryForProperty,
} from "@/components/shared/GoogleMap";
import MapPicker from "@/components/shared/MapPicker";
import { csrfFetch } from "@/lib/csrfFetch.js";
import { useUserLocation } from "@/components/shared/useUserLocation";
import { getDisplayName } from "@/lib/userDisplay";
import { roleLabel } from "@/lib/roles";
import { useToast } from "@/components/shared/ToastContext";
import { landlordConfirmationMessage, whatsappUrl } from "@/lib/whatsapp.js";

const PROPERTY_TYPES = ["Villa", "Loft", "House", "Apartment", "Townhouse"];
const MAX_IMAGES = 6;

function toMonthlyRent(p) {
  if (typeof p.monthlyRent === "number") return p.monthlyRent;
  const match = String(p.rent ?? "").match(/\$([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, "")) : 0;
}

function formatMoney(n) {
  return `$${Math.round(n).toLocaleString()}`;
}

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

function viewingWhatsAppLink(v) {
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

function ImagePreview({ src, onRemove, index }) {
  return (
    <div className="relative group">
      <img
        src={src}
        alt={`Property photo ${index + 1}`}
        className="h-14 w-18 rounded-lg object-cover border border-slate-200 shadow-sm"
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove photo ${index + 1}`}
        className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold transition-colors hover:bg-red-600 shadow-sm"
      >
        ×
      </button>
    </div>
  );
}

function InputField({ label, id, value, onChange, type = "text", placeholder }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );
}

function SelectField({ label, id, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={onChange}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

function PropertyDialog({
  open,
  onClose,
  property,
  onSave,
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const isEditing = !!property;
  const [name, setName] = useState(property?.name ?? "");
  const [address, setAddress] = useState(property?.address ?? "");
  const [city, setCity] = useState(property?.city ?? "");
  const [type, setType] = useState(property?.type ?? PROPERTY_TYPES[0]);
  const [rent, setRent] = useState(property?.monthlyRent ? String(property.monthlyRent) : "");
  const [beds, setBeds] = useState(property ? String(property.beds) : "");
  const [baths, setBaths] = useState(property ? String(property.baths) : "");
  const [sqft, setSqft] = useState(property?.sqft ? String(property.sqft) : "");
  const [deposit, setDeposit] = useState(
    property?.depositAmount != null ? String(property.depositAmount) : "",
  );
  const [availableFrom, setAvailableFrom] = useState(property?.availableFrom ?? "");
  const [status, setStatus] = useState(property?.status ?? "vacant");
  const [pets, setPets] = useState(Boolean(property?.pets));
  const [furnished, setFurnished] = useState(Boolean(property?.furnished));
  const [featured, setFeatured] = useState(Boolean(property?.featured));
  const [description, setDescription] = useState(property?.description ?? "");
  const [amenitiesText, setAmenitiesText] = useState((property?.amenities ?? []).join(", "));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState([...(property?.images ?? [])]);
  const [capturedLocation, setCapturedLocation] = useState(
    property ? { lat: property.lat, lng: property.lng } : null,
  );
  const [addressPreviewQuery, setAddressPreviewQuery] = useState("");
  const { status: geoStatus } = useUserLocation();
  const { showError, showSuccess } = useToast();

  const previewQuery = capturedLocation
    ? `${capturedLocation.lat},${capturedLocation.lng}`
    : addressPreviewQuery;

  useEffect(() => {
    const q = [address.trim(), city.trim()].filter(Boolean).join(", ");
    const timer = setTimeout(() => setAddressPreviewQuery(q), 600);
    return () => clearTimeout(timer);
  }, [address, city]);

  async function handleUploadFile(file) {
    if (images.length >= MAX_IMAGES) {
      showError(`Maximum ${MAX_IMAGES} photos.`);
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await csrfFetch("/api/upload", { method: "POST", body });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Upload failed (${res.status})`);
      setImages((prev) => [...prev, payload.url]);
      showSuccess("Photo uploaded successfully.");
    } catch (err) {
      showError(err.message || "Could not upload that image.");
    } finally {
      setUploading(false);
    }
  }

  function removeImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !city.trim()) {
      showError("Name, address and city are required.");
      return;
    }
    const monthlyRent = Number(rent);
    if (!rent.trim() || Number.isNaN(monthlyRent) || monthlyRent <= 0) {
      showError("Enter a monthly rent greater than $0.");
      return;
    }
    const payload = {
      name: name.trim(),
      address: address.trim(),
      city: city.trim(),
      type,
      monthlyRent,
      beds: Number(beds) || 0,
      baths: Number(baths) || 0,
      sqft: sqft.trim() ? Number(sqft) : null,
      depositAmount: deposit.trim() ? Number(deposit) : null,
      availableFrom: availableFrom || null,
      status,
      pets,
      furnished,
      featured,
      description: description.trim() || null,
      amenities: amenitiesText.split(",").map((a) => a.trim()).filter(Boolean),
      images: [...images],
      lat: capturedLocation?.lat ?? property?.lat ?? 0,
      lng: capturedLocation?.lng ?? property?.lng ?? 0,
    };
    setSaving(true);
    try {
      const saved = isEditing
        ? await onSave({ ...property, ...payload })
        : await onSave(payload);
      if (saved) {
        showSuccess(isEditing ? "Property updated successfully." : "Property added successfully.");
        onClose();
      }
    } catch (err) {
      showError(err.message || "Could not save this property.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 ${
        open ? "flex items-center justify-center" : "hidden"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl m-6 flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 id="dialog-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? "Edit property" : "Add property"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
            aria-label="Close dialog"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <InputField
              label="Property name"
              id="dialog-property-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sunset Boulevard Villa"
            />
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Address"
                id="dialog-property-address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setCapturedLocation(null);
                }}
                placeholder="128 Sunset Blvd"
              />
              <InputField
                label="City"
                id="dialog-property-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setCapturedLocation(null);
                }}
                placeholder="New York, NY"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                label="Type"
                id="dialog-property-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                options={PROPERTY_TYPES}
              />
              <InputField
                label="Monthly rent (USD)"
                id="dialog-property-rent"
                type="number"
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                placeholder="5400"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Beds"
                id="dialog-property-beds"
                type="number"
                value={beds}
                onChange={(e) => setBeds(e.target.value)}
                placeholder="3"
              />
              <InputField
                label="Baths"
                id="dialog-property-baths"
                type="number"
                value={baths}
                onChange={(e) => setBaths(e.target.value)}
                placeholder="2"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Living area (ft²)"
                id="dialog-property-sqft"
                type="number"
                value={sqft}
                onChange={(e) => setSqft(e.target.value)}
                placeholder="1200"
              />
              <InputField
                label="Deposit (USD)"
                id="dialog-property-deposit"
                type="number"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                placeholder="Defaults to one month"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Available from"
                id="dialog-property-available"
                type="date"
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
              />
              <SelectField
                label="Status"
                id="dialog-property-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={["vacant", "occupied"]}
              />
            </div>
            <div>
              <label htmlFor="dialog-property-amenities" className="block text-xs font-medium text-slate-600 mb-1">
                Amenities (comma-separated)
              </label>
              <input
                id="dialog-property-amenities"
                type="text"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                placeholder="Garden, Garage, Central air"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="dialog-property-description" className="block text-xs font-medium text-slate-600 mb-1">
                Description
              </label>
              <textarea
                id="dialog-property-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="What makes this home special?"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-5">
              {[
                { label: "Pets welcome", value: pets, set: setPets },
                { label: "Furnished", value: furnished, set: setFurnished },
                { label: "Featured", value: featured, set: setFeatured },
              ].map(({ label, value, set }) => (
                <label key={label} className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={value}
                    onChange={(e) => set(e.target.checked)}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                  {label}
                </label>
              ))}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Photos
              </label>
              <div className="flex flex-wrap gap-2">
                {images.map((src, i) => (
                  <ImagePreview key={i} src={src} onRemove={() => removeImage(i)} index={i} />
                ))}
              </div>
              {images.length < MAX_IMAGES && (
                <div className="mt-2 flex gap-2">
                  <label
                    className={`flex-1 cursor-pointer rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-center text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 ${
                      uploading ? "cursor-not-allowed opacity-60" : ""
                    }`}
                  >
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadFile(file);
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                    {uploading ? "Uploading…" : "Choose photo"}
                  </label>
                </div>
              )}
              {images.length > 0 && (
                <p className="mt-1.5 text-[10px] text-slate-500">
                  {images.length} photo{images.length !== 1 ? "s" : ""} — first photo is the cover. Photos are uploaded to Vercel Blob and are publicly viewable.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 hover:border-indigo-400"
              >
                <MapPinIcon className="h-3 w-3" />
                Select on map
              </button>
              {geoStatus === "denied" && (
                <p className="mt-1.5 text-[10px] text-red-600" role="status">
                  Location permission denied — enter the address manually instead.
                </p>
              )}
              {geoStatus === "unsupported" && (
                <p className="mt-1.5 text-[10px] text-slate-500" role="status">
                  This browser can’t share your current location.
                </p>
              )}
              {capturedLocation && (
                <p className="mt-1.5 text-[10px] text-slate-500" role="status">
                  Pin saved from this device — used for this property’s map location.
                </p>
              )}
            </div>
            {previewQuery && (
              <GoogleMap
                query={previewQuery}
                zoom={14}
                title={capturedLocation ? "Map centred on your current location" : "Map preview for this property"}
                wrapperClassName="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 mb-4"
                showOpenLink
              />
            )}
            <MapPicker
              open={mapOpen}
              onClose={() => setMapOpen(false)}
              initialLocation={capturedLocation}
              onConfirm={({ lat, lng, address, city }) => {
                setCapturedLocation({ lat, lng });
                if (address && !address.trim()) setAddress(address);
                if (city && !city.trim()) setCity(city);
                setMapOpen(false);
              }}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving…" : isEditing ? "Save changes" : "Add property"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LandlordDashboard({ roleKeys = [] }) {
  const { user, isAuthenticated } = useKindeBrowserClient();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewings, setViewings] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogProperty, setDialogProperty] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const { showError, showSuccess } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiJson("/api/properties?mine=1&limit=200");
        if (!cancelled) setList(data.properties ?? []);
      } catch (err) {
        if (!cancelled) showError(err.message || "Could not load your properties.");
      } finally {
        if (!cancelled) setLoading(false);
      }
      try {
        const data = await apiJson("/api/viewings?scope=received");
        if (!cancelled) {
          setViewings(data.viewings ?? []);
          setAppointments(data.viewings ?? []);
        }
      } catch {
        // Viewing queue is secondary; property errors surface above.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const totalMonthlyRent = list.reduce((sum, p) => sum + toMonthlyRent(p), 0);
  const vacantCount = list.filter((p) => p.status === "vacant").length;

  async function handleSave(property) {
    if (property.id) {
      const data = await apiJson(`/api/properties/${property.id}`, {
        method: "PATCH",
        body: JSON.stringify(property),
      });
      const saved = data.property;
      setList((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      return saved;
    }
    const data = await apiJson("/api/properties", {
      method: "POST",
      body: JSON.stringify(property),
    });
    const saved = data.property;
    setList((prev) => [...prev, saved]);
    return saved;
  }

  async function removeProperty(id) {
    const prev = list;
    setList((cur) => cur.filter((p) => p.id !== id));
    try {
      await apiJson(`/api/properties/${id}`, { method: "DELETE" });
      showSuccess("Property removed successfully.");
    } catch (err) {
      setList(prev);
      showError(err.message || "Could not remove this property.");
    }
  }

  async function respondToViewing(id, status) {
    try {
      await apiJson(`/api/viewings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setViewings((prev) =>
        prev.map((v) => (v.id === id ? { ...v, status } : v)),
      );
      showSuccess(`Viewing ${status} successfully.`);
    } catch (err) {
      showError(err.message || "Could not update that viewing request.");
    }
  }

  return (
    <section className="bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {user?.given_name ? `Welcome, ${user.given_name}` : "Landlord dashboard"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500" role="status">
              {user ? (
                <>
                  Signed in as{" "}
                  <span className="font-medium text-slate-700">{getDisplayName(user)}</span>
                  {user.email ? <> ({user.email})</> : null} — manage your vacant properties
                  below.
                </>
              ) : (
                "Manage your vacant properties below."
              )}
            </p>
            {roleKeys.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {roleKeys.map((key) => (
                  <span
                    key={key}
                    className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
                  >
                    {roleLabel(key)}
                  </span>
                ))}
              </div>
            )}
          </div>
          {user && (
            <LogoutLink className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900">
              Log out
            </LogoutLink>
          )}
        </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total properties</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{list.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total monthly rent</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{formatMoney(totalMonthlyRent)}</p>
            </div>
            <Link
              href="/dashboard/appointments"
              className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm transition-colors hover:bg-indigo-100 hover:border-indigo-300 group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider group-hover:text-indigo-700 transition-colors">
                    Viewing appointments
                  </p>
                  <p className="mt-1.5 text-3xl font-bold tracking-tight text-indigo-700">{appointments.length}</p>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-200 bg-indigo-100 text-indigo-600 group-hover:bg-indigo-200 transition-colors">
                  <WhatsAppIcon className="h-4 w-4" />
                </div>
              </div>
            </Link>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Vacant listings</p>
              <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{vacantCount}</p>
            </div>
          </div>

        {loading && (
          <p className="mt-6 text-sm text-slate-500" role="status">
            Loading your properties…
          </p>
        )}

        <div className="mt-14">
          <h2 className="text-lg font-semibold text-slate-900">Viewing requests</h2>
          {viewings.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No viewing requests yet. When a tenant books a viewing, it will appear here to confirm or cancel.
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
                  {v.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const link = viewingWhatsAppLink(v);
                          if (link) window.open(link, "_blank");
                        }}
                        className="rounded-full bg-green-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-600"
                      >
                        <WhatsAppIcon className="h-3 w-3 shrink-0" />
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToViewing(v.id, "confirmed")}
                        className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToViewing(v.id, "cancelled")}
                        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900">Your properties</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
                {p.images && p.images.length > 0 && (
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <div className="absolute inset-0 grid grid-cols-2 gap-0">
                      {p.images.slice(0, 2).map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt={`${p.name} photo ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ))}
                      {p.images.length > 2 && (
                        <div className="col-span-2 h-full bg-white/90 flex items-center justify-center text-[10px] font-semibold text-slate-500 uppercase tracking-wider shadow-inner">
                          +{p.images.length - 2}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-slate-900 leading-tight">{p.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPinIcon className="h-3 w-3 shrink-0" />
                        {p.address}, {p.city}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">{p.type}</span>
                  </div>
                  <div className="mt-auto flex items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <BedIcon className="h-3 w-3 text-slate-400" />
                      {p.beds} bd
                    </span>
                    <span className="flex items-center gap-1">
                      <BathIcon className="h-3 w-3 text-slate-400" />
                      {p.baths} ba
                    </span>
                    <span className="text-slate-900 font-medium">{p.rent}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        p.status === "vacant"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.status === "vacant" ? "Vacant" : "Occupied"}
                    </span>
                    <a
                      href={googleMapsSearchUrl(mapsQueryForProperty(p))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                    >
                      <MapPinIcon className="h-3 w-3" />
                      Maps
                    </a>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDialogProperty(p);
                        setDialogOpen(true);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" />
                      </svg>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProperty(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <CloseIcon className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div
              key="add-property"
              className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50 shadow-sm overflow-hidden flex flex-col cursor-pointer hover:border-indigo-300 hover:bg-indigo-100 transition-colors"
              onClick={() => {
                setDialogProperty(null);
                setDialogOpen(true);
              }}
            >
              <div className="p-8 flex-1 flex flex-col items-center justify-center text-center gap-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8 text-indigo-600" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span className="text-sm font-semibold text-indigo-700">Add property</span>
              </div>
            </div>
          </div>
          {list.length === 0 && (
            <p className="mt-6 text-center text-xs text-slate-500">
              No properties yet. Click “Add property” to get started.
            </p>
          )}
        </div>

        <PropertyDialog
          key={dialogOpen ? (dialogProperty?.id ?? "add") : "closed"}
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          property={dialogProperty}
          onSave={handleSave}
        />
      </div>
    </section>
  );
}
