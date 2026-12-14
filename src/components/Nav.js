import Link from "next/link";
import { HomeIcon } from "./icons";

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <HomeIcon className="h-5 w-5" />
          </span>
          Nestora
        </Link>
        <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 sm:flex">
          <Link href="/tenant" className="font-semibold text-indigo-600 transition-colors hover:text-indigo-800">
            For tenants
          </Link>
          <Link href="/#features" className="transition-colors hover:text-slate-900">Features</Link>
          <Link href="/#how" className="transition-colors hover:text-slate-900">How it works</Link>
          <Link href="/#plans" className="transition-colors hover:text-slate-900">Plans</Link>
          <Link href="/#map" className="transition-colors hover:text-slate-900">Map</Link>
        </div>
        <Link href="/#plans" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700">
          List your property
        </Link>
      </nav>
    </header>
  );
}
