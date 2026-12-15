"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import {
  BathIcon,
  BedIcon,
  CloseIcon,
  MapPinIcon,
} from "@/components/shared/icons";
import { properties as initialProperties } from "@/data/properties";
import GoogleMap, {
  googleMapsSearchUrl,
  mapsQueryForProperty,
} from "@/components/shared/GoogleMap";
import { useUserLocation } from "@/components/shared/useUserLocation";
import { getDisplayName } from "@/lib/userDisplay";
import { roleLabel } from "@/lib/roles";

const STORAGE_KEY = "nestora-landlord-properties";

function storageKeyFor(userId) {
  return userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;
}
const PROPERTY_TYPES = ["Villa", "Loft", "House", "Apartment"];
const MAX_IMAGES = 6;
const MAX_FILE_SIZE_MB = 5;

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

function loadProperties(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return initialProperties;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : initialProperties;
  } catch {
    return initialProperties;
  }
}

function saveProperties(list, storageKey) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // storage unavailable — state still works in this tab
  }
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
  addFileInputRef,
  editFileInputRef,
}) {
  const isEditing = !!property;
  const [name, setName] = useState(property?.name ?? "");
  const [address, setAddress] = useState(property?.address ?? "");
  const [city, setCity] = useState(property?.city ?? "");
  const [type, setType] = useState(property?.type ?? PROPERTY_TYPES[0]);
  const [rent, setRent] = useState(property?.monthlyRent ? String(property.monthlyRent) : "");
  const [beds, setBeds] = useState(property ? String(property.beds) : "");
  const [baths, setBaths] = useState(property ? String(property.baths) : "");
  const [images, setImages] = useState([...(property?.images ?? [])]);
  const [capturedLocation, setCapturedLocation] = useState(
    property ? { lat: property.lat, lng: property.lng } : null,
  );
  const [addressPreviewQuery, setAddressPreviewQuery] = useState("");
  const [error, setError] = useState("");
  const { status: geoStatus, locate: locateDevice, isLocating } = useUserLocation();

  const previewQuery = capturedLocation
    ? `${capturedLocation.lat},${capturedLocation.lng}`
    : addressPreviewQuery;

  useEffect(() => {
    const q = [address.trim(), city.trim()].filter(Boolean).join(", ");
    const timer = setTimeout(() => setAddressPreviewQuery(q), 600);
    return () => clearTimeout(timer);
  }, [address, city]);

  function handleAddImage(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const next = [...images];
    for (const file of files) {
      if (next.length >= MAX_IMAGES) break;
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > MAX_FILE_SIZE_MB) {
        setError(`Image "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB.`);
        continue;
      }
      if (!file.type.startsWith("image/")) {
        setError(`"${file.name}" is not a valid image.`);
        continue;
      }
      next.push(URL.createObjectURL(file));
    }
    setImages(next);
    setError("");
  }

  function removeImage(index) {
    const next = [...images];
    URL.revokeObjectURL(next[index]);
    next.splice(index, 1);
    setImages(next);
  }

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
    const payload = {
      name: name.trim(),
      address: address.trim(),
      city: city.trim(),
      type,
      rent: formatRent(monthlyRent),
      monthlyRent,
      beds: Number(beds) || 0,
      baths: Number(baths) || 0,
      images: [...images],
      ...(capturedLocation
        ? { lat: capturedLocation.lat, lng: capturedLocation.lng }
        : {}),
    };
    if (isEditing) {
      onSave({ ...property, ...payload });
    } else {
      onSave(payload);
    }
    onClose();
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
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Photos
              </label>
              <div className="flex flex-wrap gap-2">
                {images.map((src, i) => (
                  <ImagePreview key={i} src={src} onRemove={() => removeImage(i)} index={i} />
                ))}
                {images.length < MAX_IMAGES && (
                  <label className="relative group cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      ref={isEditing ? editFileInputRef : addFileInputRef}
                      className="hidden"
                      onChange={handleAddImage}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        (isEditing ? editFileInputRef : addFileInputRef).current?.click()
                      }
                      className="h-8 w-8 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                    >
                      +
                    </button>
                  </label>
                )}
              </div>
              {images.length > 0 && (
                <p className="mt-1.5 text-[10px] text-slate-500">
                  {images.length} photo{images.length !== 1 ? "s" : ""}
                </p>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => locateDevice((coords) => setCapturedLocation(coords))}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
              >
                <MapPinIcon className="h-3 w-3" />
                {isLocating ? "Locating…" : capturedLocation ? "My current location ✓" : "Use my current location"}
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
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-600">
                {error}
              </p>
            )}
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
                className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                {isEditing ? "Save changes" : "Add property"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LandlordDashboard({ user, roleKeys = [] }) {
  const storageKey = storageKeyFor(user?.id);
  const [list, setList] = useState(() => loadProperties(storageKey));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogProperty, setDialogProperty] = useState(null);
  const addFileInputRef = useRef(null);
  const editFileInputRef = useRef(null);

  useEffect(() => {
    saveProperties(list, storageKey);
  }, [list, storageKey]);

  const totalMonthlyRent = list.reduce((sum, p) => sum + toMonthlyRent(p), 0);
  const averageMonthlyRent = list.length ? totalMonthlyRent / list.length : 0;
  const vacantCount = list.filter((p) => p.status === "vacant").length;

  function handleSave(property) {
    if (property.id) {
      setList((prev) =>
        prev.map((p) => (p.id === property.id ? property : p)),
      );
    } else {
      const newProperty = {
        ...property,
        id: propertyId(property.name, list.length),
        status: "vacant",
      };
      setList((prev) => [...prev, newProperty]);
    }
  }

  function removeProperty(id) {
    setList((prev) => prev.filter((p) => p.id !== id));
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Average monthly rent</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{list.length ? formatMoney(averageMonthlyRent) : "$0"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Vacant listings</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{vacantCount}</p>
          </div>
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
          addFileInputRef={addFileInputRef}
          editFileInputRef={editFileInputRef}
        />
      </div>
    </section>
  );
}
