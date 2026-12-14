"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { HomeIcon } from "@/components/shared/icons";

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

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white py-2 shadow-lg">
                  {sections.map((s) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/landlord/dashboard" className="hidden rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 sm:inline-block">
              List your property
            </Link>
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
              <Link
                href="/landlord/dashboard"
                onClick={() => setMobileOpen(false)}
                className="mt-4 rounded bg-indigo-600 px-3 py-2 text-center font-semibold text-white hover:bg-indigo-500"
              >
                List your property
              </Link>
            </div>
          </aside>
        </div>
    </>
  );
}