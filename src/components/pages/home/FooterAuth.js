"use client";

import Link from "next/link";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink, LogoutLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";

const linkClass = "transition-colors hover:text-white";

export default function FooterAuth() {
  const { isAuthenticated, isLoading } = useKindeBrowserClient();

  if (isLoading) return null;

  if (isAuthenticated) {
    return (
      <>
        <Link href="/landlord/dashboard" className={linkClass}>
          Dashboard
        </Link>
        <LogoutLink className={linkClass}>Log out</LogoutLink>
      </>
    );
  }

  return (
    <>
      <LoginLink postLoginRedirectURL="/landlord/dashboard" className={linkClass}>
        Log in
      </LoginLink>
      <RegisterLink postLoginRedirectURL="/landlord/dashboard" className={linkClass}>
        Sign up
      </RegisterLink>
    </>
  );
}
