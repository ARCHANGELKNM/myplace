"use client";

import { useState } from "react";
import Image from "next/image";
import { normalizeImageUrls } from "@/lib/imageUrl.js";

export default function PropertyGallery({ property }) {
  const [active, setActive] = useState(0);
  const images = normalizeImageUrls(property.images?.length ? property.images : [property.image]);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-400">
        No photos yet
      </div>
    );
  }

  const activeImage = images[Math.min(active, images.length - 1)];

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <Image
          src={activeImage}
          alt={`${property.name} — photo ${active + 1}`}
          width={1400}
          height={900}
          priority={active === 0}
          className="aspect-[16/10] w-full object-cover"
          sizes="(max-width: 1024px) 100vw, 760px"
        />
        <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-medium text-white">
          {active + 1} / {images.length}
        </span>
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3" role="group" aria-label="Property photos">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={active === i}
              aria-label={`Show photo ${i + 1} of ${property.name}`}
              className={`overflow-hidden rounded-xl border-2 transition-colors ${
                active === i ? "border-indigo-600" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={src}
                alt=""
                width={220}
                height={140}
                className="h-16 w-24 object-cover sm:h-20 sm:w-32"
                sizes="128px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
