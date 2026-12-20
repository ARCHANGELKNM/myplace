const CSRF_COOKIE = "csrf_token";

/** Cryptographically random CSRF token. */
export function generateCsrfToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

/** Read the csrf_token cookie from an incoming request. */
export function getCsrfCookie(req) {
  return req.cookies.get(CSRF_COOKIE)?.value ?? null;
}

/** Verify the X-CSRF-Token header matches the csrf_token cookie. */
export function verifyCsrf(req) {
  const cookieToken = getCsrfCookie(req);
  const headerToken = req.headers.get("x-csrf-token");
  return Boolean(cookieToken && headerToken && cookieToken === headerToken);
}

/** Attach the csrf_token cookie to an outgoing response. */
export function setCsrfCookie(response, token) {
  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
