"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FilterChips } from "@/components/ui/FilterChips";
import { Icon } from "@/components/ui/Icon";
import { PHOTO_CATEGORIES } from "@/lib/community/rules";
import type { PublicPhoto } from "@/lib/queries";
import { PillSelect } from "./PillSelect";

const PAGE = 16;

export function GalleryBrowser({ photos }: { photos: readonly PublicPhoto[] }) {
  const [category, setCategory] = useState("all");
  const [region, setRegion] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<PublicPhoto | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const regions = [...new Set(photos.map((p) => p.region).filter((r): r is string => Boolean(r)))];
  const found = photos.filter((p) => (category === "all" || p.category === category) && (!region || p.region === region));
  return (
    <section aria-label="Photos" className="mt-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <FilterChips label="Kind of photo" mode="single" value={[category]} onChange={(next) => setCategory(next[0] ?? "all")} options={[{ value: "all", label: "All" }, ...PHOTO_CATEGORIES]} />
        <PillSelect label="Region" value={region} onChange={setRegion} options={[{ value: "", label: "All regions" }, ...regions.map((r) => ({ value: r, label: r }))]} />
      </div>
      {found.length === 0 ? <p className="text-ink-2">No photos here yet.</p> : null}
      <div className="columns-2 gap-4 md:columns-3 md:gap-6 lg:columns-4">
        {found.slice(0, shown).map((p) => (
          <button
            key={p.id}
            type="button"
            aria-label={`View photo: ${p.caption}`}
            onClick={() => {
              setOpen(p);
              viewer.current?.showModal();
            }}
            className="group relative mb-4 block w-full cursor-pointer break-inside-avoid overflow-hidden rounded-card bg-mist md:mb-6"
          >
            <Image src={p.src} alt="" width={600} height={600} sizes="(min-width: 1024px) 285px, (min-width: 768px) 33vw, 50vw" className="h-auto w-full transition-transform group-hover:scale-[1.02]" />
            <span className="absolute bottom-3 left-3 flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1.5 text-[12px] font-semibold">
              <Icon name="image" size={14} />
              <span className="truncate">{p.caption}</span>
            </span>
          </button>
        ))}
      </div>
      {found.length > shown ? (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={() => setShown(shown + PAGE)}>
            Load more photos
          </Button>
        </div>
      ) : null}
      <dialog ref={viewer} aria-label="Photo" onClose={() => setOpen(null)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="m-auto max-h-[92vh] max-w-[min(92vw,1000px)] rounded-card bg-white p-0 backdrop:bg-ink/80">
        {open ? (
          <figure className="p-4">
            <Image src={open.src} alt={open.caption} width={1200} height={1200} className="mx-auto h-auto max-h-[74vh] w-auto rounded-input" />
            <figcaption className="mt-4 flex items-center justify-between gap-4">
              <span className="min-w-0">
                <span className="block font-semibold break-words">{open.caption}</span>
                <span className="text-[14px] text-ink-2">{[open.name, open.region].filter(Boolean).join(", ")}</span>
              </span>
              <Button size="sm" variant="outline" onClick={() => viewer.current?.close()}>
                Close
              </Button>
            </figcaption>
          </figure>
        ) : null}
      </dialog>
    </section>
  );
}
