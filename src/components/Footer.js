import Link from "next/link";
import { HomeIcon } from "./icons";

export default function Footer() {
  return (
    <footer className="bg-slate-950 px-6 py-12 text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <HomeIcon className="h-5 w-5" />
          </span>
          Nestora
        </Link>
        <div className="flex flex-wrap justify-center gap-8 text-sm">
          <Link href="/tenant" className="transition-colors hover:text-white">Tenant viewing</Link>
          <Link href="/#features" className="transition-colors hover:text-white">Features</Link>
          <Link href="/#plans" className="transition-colors hover:text-white">Plans</Link>
          <Link href="/#map" className="transition-colors hover:text-white">Map</Link>
        </div>
        <p className="text-sm">© Nestora. List vacant properties. Find tenants.</p>
      </div>
    </footer>
  );
}
