import Image from "next/image";
import type { PublicReview } from "@/lib/queries";
import { Stars } from "./Stars";

const WORDS: Record<string, string> = { run: "run", walk: "walk", cycle: "ride" };

export function ReviewCard({ review: r }: { review: PublicReview }) {
  return (
    <article className="rounded-card border border-line bg-white p-6">
      <Stars value={r.stars} />
      {r.photo ? <Image src={r.photo} alt={`Photo from ${r.name}`} width={600} height={400} className="mt-4 aspect-[3/2] w-full rounded-input object-cover" /> : null}
      <p className="mt-4 text-[16px] leading-6 break-words whitespace-pre-line">“{r.text}”</p>
      <div className="mt-5 flex items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pastel text-[14px] font-bold">
          {Array.from(r.name)[0]}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold break-words">{r.name}</span>
          <span className="block text-[13px] text-ink-2">{[r.region ?? r.title, `${r.distanceKm} km ${WORDS[r.activity]}`, r.city].filter(Boolean).join(", ")}</span>
        </span>
      </div>
    </article>
  );
}
