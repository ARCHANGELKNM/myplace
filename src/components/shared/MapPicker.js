"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CloseIcon, MapPinIcon, SearchIcon } from "@/components/shared/icons";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [51.505, -0.09];

function MapClick({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng) });
  return null;
}

function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const raf = requestAnimationFrame(() => map.invalidateSize());
    const timer = setInterval(() => map.invalidateSize(), 200);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, [map]);
  return null;
}

async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`,
      { headers: { "User-Agent": "myplace/1.0" } },
    );
    if (!res.ok) return {};
    const data = await res.json();
    const addr = data.address ?? {};
    return {
      address: [addr.house_number, addr.road].filter(Boolean).join(" ") || undefined,
      city:
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        addr.suburb ||
        undefined,
    };
  } catch {
    return {};
  }
}

async function forwardGeocode(query) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&accept-language=en&limit=5`,
      { headers: { "User-Agent": "myplace/1.0" } },
    );
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export default function MapPicker({
  open,
  onClose,
  onConfirm,
  initialLocation,
}) {
  const [selected, setSelected] = useState(initialLocation ?? null);
  const [resolved, setResolved] = useState({});
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [resultsOpen, setResultsOpen] = useState(false);
  const debounceRef = useRef(null);
  const mapRef = useRef(null);

  const handleSearchChange = useCallback(
    (value) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (!value.trim()) {
        setResults([]);
        setResultsOpen(false);
        return;
      }
      debounceRef.current = setTimeout(async () => {
        const data = await forwardGeocode(value.trim());
        setResults(data);
        setResultsOpen(data.length > 0);
      }, 300);
    },
    [],
  );

  const onMapClick = useCallback(
    ({ lat, lng }) => {
      setSelected({ lat, lng });
      setResultsOpen(false);
      setGeocoding(true);
      reverseGeocode(lat, lng).then((parts) => {
        setResolved(parts);
        setGeocoding(false);
      });
    },
    [],
  );

  const useCurrent = useCallback(() => {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelected(loc);
        setResultsOpen(false);
        setGeocoding(true);
        reverseGeocode(loc.lat, loc.lng).then((parts) => {
          setResolved(parts);
          setGeocoding(false);
        });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  const handleConfirm = useCallback(() => {
    if (!selected) return;
    onConfirm?.({ ...selected, ...resolved });
  }, [selected, resolved, onConfirm]);

  const selectResult = useCallback(
    (item) => {
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lon);
      setSelected({ lat, lng });
      setResolved({
        address: item.address?.house_number && item.address?.road
          ? `${item.address.house_number} ${item.address.road}`
          : item.display_name?.split(",")[0],
        city: item.address?.city || item.address?.town || item.address?.village,
      });
      setQuery(item.display_name);
      setResultsOpen(false);
      if (mapRef.current) {
        mapRef.current.flyTo([lat, lng], 15);
      }
    },
    [],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-2xl m-4 flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 id="map-picker-title" className="text-lg font-semibold text-slate-900">
            Pick a location
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
            aria-label="Close map picker"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div>
            <div className="relative mb-3">
              <SearchIcon
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => setResultsOpen(results.length > 0)}
                placeholder="Search address, city or landmark…"
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                aria-label="Search location"
              />
            </div>
            {resultsOpen && results.length > 0 && (
              <div className="absolute z-10 w-full mt-1 rounded-lg border border-slate-200 bg-white shadow-lg max-h-48 overflow-y-auto">
                {results.map((item) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onClick={() => selectResult(item)}
                    className="w-full flex justify-between px-3 py-2 text-sm text-slate-700 hover:bg-indigo-50"
                  >
                    <div className="truncate">
                      {item.display_name}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="relative flex-1 min-h-[400px]">
            <MapContainer
              ref={mapRef}
              center={
                initialLocation
                  ? [initialLocation.lat, initialLocation.lng]
                  : DEFAULT_CENTER
              }
              zoom={13}
              style={{ height: "100%", width: "100%" }}
              className="rounded-xl border border-slate-200"
            >
              <TileLayer
                attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {selected && (
                <Marker position={[selected.lat, selected.lng]}>
                  <Popup>
                    {`${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`}
                  </Popup>
                </Marker>
              )}
              <MapClick onClick={onMapClick} />
              <MapResizer />
            </MapContainer>
          </div>
          {selected && (
            <p className="text-[10px] text-slate-500 text-center">
              {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={useCurrent}
              disabled={locating || geocoding}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 hover:border-indigo-400 disabled:opacity-60"
            >
              <MapPinIcon className="h-3 w-3" />
              {locating ? "Locating…" : "Use my current location"}
            </button>
            <button
              type="button"
              disabled={!selected || geocoding}
              onClick={handleConfirm}
              className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {geocoding ? "Finding address…" : "Use this location"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
