"use client";

import { MapPinIcon } from "@/components/shared/icons";
import { distanceMiles, formatDistance } from "@/components/shared/geo";
import { useUserLocation } from "@/components/shared/useUserLocation";

export default function DistanceFromYou({ property }) {
  const { location, status, locate, isLocating } = useUserLocation({ autoIfGranted: true });

  if (status === "denied") {
    return (
      <p className="text-sm text-slate-500" role="status">
        Location permission denied — allow location access in your browser to see how far this home is from you.
      </p>
    );
  }
  if (status === "unsupported") {
    return (
      <p className="text-sm text-slate-500" role="status">
        This browser can’t share your current location.
      </p>
    );
  }
  if (!location) {
    return (
      <button
        type="button"
        onClick={() => locate()}
        disabled={isLocating}
        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
      >
        <MapPinIcon className="h-4 w-4" />
        {isLocating ? "Locating…" : "Use my current location"}
      </button>
    );
  }

  const distance = formatDistance(distanceMiles(location, property));
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${location.lat},${location.lng}&destination=${property.lat},${property.lng}`;

  return (
    <div className="flex flex-wrap items-center gap-3" role="status">
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{distance}</span> from your current location
      </p>
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
      >
        <MapPinIcon className="h-4 w-4" />
        Get directions from me
      </a>
    </div>
  );
}
