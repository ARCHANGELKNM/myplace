"use client";

import Link from "next/link";
import { BathIcon, BedIcon, HeartIcon, MapPinIcon, PawIcon, RulerIcon } from "@/components/shared/icons";
import { useShortlist } from "@/components/shared/useShortlist";
import { normalizeImageUrl } from "@/lib/imageUrl.js";

export default function PropertyCard({ property: p, selected = false, onSelect }) {
  const { ids, toggle } = useShortlist();
  const saved = ids.includes(p.id);
  const image = normalizeImageUrl(p.image);

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors ${
        selected ? "border-indigo-500 ring-1 ring-indigo-500" : "border-slate-200"
      }`}
    >
      <div className="relative">
        <Link
          href={`/tenant/${p.id}`}
          onClick={() => onSelect?.(p)}
          aria-label={`View ${p.name}`}
          className="block"
        >
          {image && (
            <img
              src={image}
              alt={p.name}
              width={800}
              height={500}
              className="aspect-[16/10] w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          )}
        </Link>
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-slate-900 shadow-sm">
          {p.rent}
        </span>
        {p.featured && (
          <span className="absolute bottom-3 left-3 rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white">
            Featured
          </span>
        )}
        <button
          type="button"
          onClick={() => toggle(p.id)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${p.name} from shortlist` : `Shortlist ${p.name}`}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-colors ${
            saved
              ? "bg-rose-500 text-white hover:bg-rose-600"
              : "bg-white/95 text-slate-600 hover:text-rose-500"
          }`}
        >
          <HeartIcon className="h-4.5 w-4.5" filled={saved} />
        </button>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/tenant/${p.id}`} onClick={() => onSelect?.(p)} className="hover:text-indigo-700">
            <h3 className="font-semibold leading-snug text-slate-900">{p.name}</h3>
          </Link>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {p.type}
          </span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
          <MapPinIcon className="h-4 w-4 shrink-0 text-indigo-500" />
          {p.address}, {p.city}
        </p>

        <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <BedIcon className=" h-4 w-4 text-slate-400" />
            {p.beds} bd
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BathIcon className="h-4 w-4 text-slate-400" />
            {p.baths} ba
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RulerIcon className="h-4 w-4 text-slate-400" />
            {p.sqft.toLocaleString()} ft²
          </span>
          {p.pets && (
            <span className="inline-flex items-center gap-1.5 text-emerald-600">
              <PawIcon className="h-4 w-4" />
              Pets OK
            </span>
          )}
        </dl>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs text-slate-500">
            Available{" "}
            <span className={p.available === "Now" ? "font-semibold text-emerald-600" : "font-medium text-slate-700"}>
              {p.available}
            </span>
          </span>
          <Link
            href={`/tenant/${p.id}`}
            onClick={() => onSelect?.(p)}
            className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Book a viewing
          </Link>
        </div>
      </div>
    </article>
  );
}
