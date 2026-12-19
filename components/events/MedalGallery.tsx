"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type GalleryView = { label: string; art: ReactNode };

/** The medal, large, with a thumbnail per view: front, back, ribbon, on the board (design 03). */
export function MedalGallery({ views, tint }: { views: GalleryView[]; tint: string }) {
  const [current, setCurrent] = useState(0);
  return (
    <div className="min-w-0">
      <div className="relative aspect-[640/580] overflow-hidden rounded-panel" style={{ backgroundColor: tint }}>
        <div aria-hidden className="absolute top-[46%] left-1/2 aspect-square w-[112%] -translate-x-1/2 rounded-full bg-white/45" />
        <div className="absolute inset-[6%]">{views[current].art}</div>
      </div>
      {views.length > 1 ? (
        <ul className="mt-4 grid grid-cols-4 gap-3 md:gap-6" aria-label="Medal views">
          {views.map((v, i) => (
            <li key={v.label}>
              <button type="button" aria-pressed={i === current} onClick={() => setCurrent(i)} className="group w-full rounded-input text-center">
                <span
                  aria-hidden
                  className={cn(
                    "relative block aspect-[640/500] overflow-hidden rounded-input outline-offset-0",
                    i === current ? "outline-2 outline-ink" : "outline outline-line group-hover:outline-ink-3",
                  )}
                  style={{ backgroundColor: tint }}
                >
                  <span className="absolute inset-[8%] block">{v.art}</span>
                </span>
                <span className={cn("mt-2 block text-[13px] leading-[18px]", i === current ? "font-bold text-ink" : "font-medium text-ink-2")}>{v.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
