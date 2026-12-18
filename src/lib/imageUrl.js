const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i;

export function normalizeImageUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname.startsWith("/api/images/") && LOCAL_HOST.test(parsed.hostname)) {
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Relative URLs are already domain-independent.
  }
  return trimmed;
}

export function normalizeImageUrls(urls) {
  return (Array.isArray(urls) ? urls : [urls])
    .map(normalizeImageUrl)
    .filter((url) => /^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(url));
}