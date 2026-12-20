const CSRF_COOKIE = "csrf_token";

function getCsrfToken() {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CSRF_COOKIE}=([^;]*)`),
  );
  return match?.[1] ?? "";
}

/**
 * fetch() wrapper that automatically attaches the CSRF token from the
 * csrf_token cookie as an X-CSRF-Token header on every request.
 * Safe to use for GET too — the header is harmless on read-only calls.
 */
export async function csrfFetch(input, options = {}) {
  const headers = {
    ...options.headers,
    "X-CSRF-Token": getCsrfToken(),
  };
  return fetch(input, { ...options, headers });
}
