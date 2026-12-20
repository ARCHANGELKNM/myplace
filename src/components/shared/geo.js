export function distanceMiles(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** Haversine distance between two {lat, lng} points in kilometers. */
export function distanceKm(a, b) {
  return distanceMiles(a, b) * 1.609344;
}

/** True when `point` is within `radiusKm` of `origin`. */
export function withinRadiusKm(origin, point, radiusKm) {
  return distanceKm(origin, point) <= radiusKm;
}

/** Default search radius: properties within 1,000 km of the user. */
export const DEFAULT_RADIUS_KM = 1000;

export function formatDistanceKm(km) {
  if (km < 0.05) return "here";
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function formatDistance(miles) {
  if (miles < 0.05) return "here";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}
