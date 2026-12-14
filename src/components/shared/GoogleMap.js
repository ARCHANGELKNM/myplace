export function mapsQueryForProperty(p) {
  return [p.address, p.city, p.lat, p.lng]
    .filter(Boolean)
    .join(", ");
}

export function googleMapsSearchUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function GoogleMap({
  query,
  zoom = 14,
  title = "Map preview",
  wrapperClassName = "",
  showOpenLink = false,
}) {
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=${zoom}`;
  return (
    <div className={wrapperClassName}>
      <iframe
        src={src}
        title={title}
        className="aspect-video w-full border-0"
        allowFullScreen
        loading="lazy"
      />
      {showOpenLink && (
        <a
          href={googleMapsSearchUrl(query)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
        >
          Open in Google Maps
        </a>
      )}
    </div>
  );
}
