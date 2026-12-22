import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";
import { NextResponse } from "next/server";
import { generateCsrfToken, setCsrfCookie, verifyCsrf } from "@/lib/csrf.js";

const CSRF_COOKIE_NAME = "csrf_token";
const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// Routes protected by Kinde auth (existing behaviour).
const PROTECTED_PATHS = [
  "/dashboard",
  "/landlord/dashboard",
  "/tenant",
  "/tenant/account",
  "/onboarding",
];

function isProtectedPath(pathname) {
  return PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

export async function proxy(request) {
  // 0. Enforce HTTPS in production — redirect any HTTP request before any
  // auth/CSRF logic runs, so nothing is ever processed over plaintext.
  if (process.env.NODE_ENV === "production") {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto === "http") {
      const url = request.nextUrl.clone();
      url.protocol = "https:";
      return NextResponse.redirect(url, 301);
    }
  }

  // 1. CSRF validation for state-changing API calls.
  if (
    request.nextUrl.pathname.startsWith("/api/") &&
    MUTATION_METHODS.has(request.method)
  ) {
    if (!verifyCsrf(request)) {
      return NextResponse.json(
        { error: "CSRF token missing or invalid" },
        { status: 403 },
      );
    }
  }

  // 2. Kinde auth for protected routes (unchanged behaviour).
  let response;
  if (isProtectedPath(request.nextUrl.pathname)) {
    response = await withAuth(request, {
      publicPaths: [],
      isReturnToCurrentPage: true,
    });
  } else {
    response = NextResponse.next();
  }

  // 3. Issue a csrf_token cookie on first visit so clients can read it.
  if (!request.cookies.get(CSRF_COOKIE_NAME)?.value) {
    setCsrfCookie(response, generateCsrfToken());
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/landlord/dashboard",
    "/landlord/dashboard/:path*",
    "/tenant/account",
    "/tenant/account/:path*",
    "/onboarding",
    "/onboarding/:path*",
    "/api/:path*",
    "/",
    "/tenant",
    "/tenant/:path*",
  ],
};
