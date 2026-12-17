import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";

export async function proxy(request) {
  return withAuth(request, {
    publicPaths: [],
    isReturnToCurrentPage: true,
  });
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
  ],
};
