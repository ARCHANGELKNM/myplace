import { HomeIcon } from "@/components/shared/icons";
import FooterAuth from "@/components/pages/home/FooterAuth";

export default function Footer() {
  return (
    <footer className="bg-slate-950 px-6 py-12 text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
        <a href="#" className="flex items-center gap-2 text-lg font-bold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <HomeIcon className="h-5 w-5" />
          </span>
          Nestora
        </a>
        <div className="flex gap-8 text-sm">
          <a href="#features" className="transition-colors hover:text-white">Features</a>
          <a href="#plans" className="transition-colors hover:text-white">Plans</a>
          <a href="#map" className="transition-colors hover:text-white">Map</a>
          <FooterAuth />
        </div>
        <p className="text-sm">© Nestora. List vacant properties. Find tenants.</p>
      </div>
    </footer>
  );
}
