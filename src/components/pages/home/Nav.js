"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LoginLink, LogoutLink, PortalLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { HomeIcon } from "@/components/shared/icons";
import { getDisplayName, getInitials } from "@/lib/userDisplay";
import { LANDLORD_ROLES, ROLE_KEYS, hasAnyRole, normalizeRoleKeys, roleLabel } from "@/lib/roles";

const ONBOARDING_FOR_LANDLORD = "/onboarding?next=%2Flandlord%2Fdashboard";

const sections = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how" },
  { label: "Plans", href: "/#plans" },
  { label: "Map", href: "/#map" },
];

const links = [
  { label: "Tenants", href: "/tenant" },
  { label: "Landlords", href: "/landlord/dashboard" },
];

function UserAvatar({ user, className = "h-8 w-8 text-xs" }) {
  if (user?.picture) {
    return (
      <span
        aria-hidden="true"
        className={`${className} shrink-0 rounded-full bg-slate-200 bg-cover bg-center`}
        style={{ backgroundImage: `url("${user.picture}")` }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-indigo-600 font-bold text-white`}
    >
      {getInitials(user)}
    </span>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const authMenuRef = useRef(null);
  const { user, isAuthenticated, isLoading, getAccessToken } = useKindeBrowserClient();
  const roleKeys = normalizeRoleKeys(getAccessToken()?.roles);
  const displayRoleKeys = roleKeys.length > 0 ? roleKeys : isAuthenticated ? [ROLE_KEYS.TENANT] : [];
  const canListProperties = hasAnyRole(roleKeys, LANDLORD_ROLES);
  const portalReturnUrl =
    typeof window !== "undefined" ? `${window.location.origin}/landlord/dashboard` : "/landlord/dashboard";

  useEffect(() => {
    if (!authOpen) return;
    function onPointerDown(e) {
      if (authMenuRef.current && !authMenuRef.current.contains(e.target)) {
        setAuthOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === "Escape") setAuthOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [authOpen]);

  const ctaClass =
    "hidden rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 sm:inline-block";

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <HomeIcon className="h-5 w-5" />
            </span>
            Nestora
          </Link>
          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 sm:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-slate-900">
                {l.label}
              </Link>
            ))}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1 transition-colors hover:text-slate-900"
                aria-haspopup="menu"
                aria-expanded={open}
              >
                Sections
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.4a.75.75 0 01-1.08 0l-4.25-4.4a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white py-2 shadow-lg" role="menu">
                  {sections.map((s) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      role="menuitem"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isLoading ? (
              <span aria-hidden="true" className="hidden h-9 w-24 animate-pulse rounded-full bg-slate-200 sm:block" />
            ) : isAuthenticated && user ? (
              <div className="relative hidden sm:block" ref={authMenuRef}>
                <button
                  type="button"
                  onClick={() => setAuthOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
                  aria-haspopup="menu"
                  aria-expanded={authOpen}
                >
                  <UserAvatar user={user} />
                  <span className="max-w-28 truncate">{getDisplayName(user)}</span>
                  <svg className="h-4 w-4 text-slate-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.4a.75.75 0 01-1.08 0l-4.25-4.4a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {authOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white py-2 shadow-lg" role="menu">
                    <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
                      <UserAvatar user={user} className="h-10 w-10 text-sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{getDisplayName(user)}</p>
                        {user.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}
                        {displayRoleKeys.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {displayRoleKeys.map((key) => (
                              <span key={key} className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                                {roleLabel(key)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-slate-400">No role assigned yet</p>
                        )}
                      </div>
                    </div>
                    {canListProperties ? (
                      <Link
                        href="/landlord/dashboard"
                        onClick={() => setAuthOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        role="menuitem"
                      >
                        Landlord dashboard
                      </Link>
                    ) : (
                      <Link
                        href={ONBOARDING_FOR_LANDLORD}
                        onClick={() => setAuthOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        role="menuitem"
                      >
                        Set up landlord access
                      </Link>
                    )}
                    <Link
                      href="/tenant"
                      onClick={() => setAuthOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      role="menuitem"
                    >
                      Browse properties
                    </Link>
                    <Link
                      href="/tenant/account"
                      onClick={() => setAuthOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      role="menuitem"
                    >
                      My shortlist &amp; viewings
                    </Link>
                    <Link
                      href="/onboarding"
                      onClick={() => setAuthOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      role="menuitem"
                    >
                      Your roles
                    </Link>
                    <PortalLink
                      returnUrl={portalReturnUrl}
                      onClick={() => setAuthOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      role="menuitem"
                    >
                      Manage account
                    </PortalLink>
                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <LogoutLink
                        onClick={() => setAuthOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      >
                        Log out
                      </LogoutLink>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <LoginLink
                postLoginRedirectURL="/landlord/dashboard"
                className="hidden text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 sm:inline-block"
              >
                Log in
              </LoginLink>
            )}
            {isLoading ? (
              <span aria-hidden="true" className="hidden h-9 w-36 animate-pulse rounded-full bg-slate-200 sm:block" />
            ) : isAuthenticated ? (
              <Link href={canListProperties ? "/landlord/dashboard" : ONBOARDING_FOR_LANDLORD} className={ctaClass}>
                List your property
              </Link>
            ) : (
              <RegisterLink
                postLoginRedirectURL="/landlord/dashboard"
                className={ctaClass}
              >
                List your property
              </RegisterLink>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 sm:hidden"
              aria-label="Open menu"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </nav>
      </header>
<div className={`fixed inset-0 z-[100] sm:hidden transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className={`absolute left-0 top-0 h-full w-72 bg-slate-900 p-4 text-slate-100 shadow-2xl transition-transform duration-300 ease-out ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Nestora</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-slate-400 hover:text-white"
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-1 text-sm">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="rounded px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-white">
                  {l.label}
                </Link>
              ))}
              <div className="mt-4 border-t border-slate-700 pt-4">
                <p className="mb-2 px-3 text-xs font-semibold uppercase text-slate-500">Sections</p>
                {sections.map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-white"
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
              {isLoading ? (
                <span aria-hidden="true" className="mt-4 block h-10 animate-pulse rounded bg-slate-800" />
              ) : isAuthenticated && user ? (
                <div className="mt-4 border-t border-slate-700 pt-4">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <UserAvatar user={user} className="h-9 w-9 text-xs" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{getDisplayName(user)}</p>
                      {user.email && <p className="truncate text-xs text-slate-400">{user.email}</p>}
                      {displayRoleKeys.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {displayRoleKeys.map((key) => (
                            <span key={key} className="rounded-full bg-indigo-600/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
                              {roleLabel(key)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-slate-500">No role assigned yet</p>
                      )}
                    </div>
                  </div>
                  <Link
                    href="/onboarding"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-white"
                  >
                    Your roles
                  </Link>
                  <PortalLink
                    returnUrl={portalReturnUrl}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-white"
                  >
                    Manage account
                  </PortalLink>
                  <LogoutLink
                    onClick={() => setMobileOpen(false)}
                    className="block rounded px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-white"
                  >
                    Log out
                  </LogoutLink>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <LoginLink
                    postLoginRedirectURL="/landlord/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded border border-slate-700 px-3 py-2 text-center font-semibold text-slate-100 hover:bg-slate-800"
                  >
                    Log in
                  </LoginLink>
                  <RegisterLink
                    postLoginRedirectURL="/landlord/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded bg-indigo-600 px-3 py-2 text-center font-semibold text-white hover:bg-indigo-500"
                  >
                    Sign up
                  </RegisterLink>
                </div>
              )}
              {isAuthenticated && (
                <Link
                  href={canListProperties ? "/landlord/dashboard" : ONBOARDING_FOR_LANDLORD}
                  onClick={() => setMobileOpen(false)}
                  className="mt-4 rounded bg-indigo-600 px-3 py-2 text-center font-semibold text-white hover:bg-indigo-500"
                >
                  List your property
                </Link>
              )}
            </div>
          </aside>
        </div>
    </>
  );
}
