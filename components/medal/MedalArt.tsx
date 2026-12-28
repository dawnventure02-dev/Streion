import Image from "next/image";
import { useId } from "react";
import { Emblem } from "@/components/ui/Icon";
import { specialMedal, type PublicEvent } from "@/lib/events";
import { cn } from "@/lib/cn";

/** A region medal front, or the ribbon medal that stands in for festival and exclusive events. `eager`: the first big picture on a page. */
export function MedalArt({ event, sizes, className, eager = false }: { event: PublicEvent; sizes: string; className?: string; eager?: boolean }) {
  if (event.region) {
    return (
      <div className={cn("relative", className)}>
        <Image src={event.region.medalFrontUrl} alt={`${event.region.name} medal`} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className="object-contain drop-shadow-sm" />
      </div>
    );
  }
  return <SpecialMedal slug={event.slug} title={event.title} className={className} />;
}

/** Ribbon + enamel disc + emblem (design 02, "Festival special"). Placeholder art until designed. */
export function SpecialMedal({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const { emblem, color, label } = specialMedal(slug);
  const sheenId = `sheen-${useId().replace(/:/g, "")}`;
  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 120 150" className="absolute inset-0 size-full" role="img" aria-label={`${title} medal`}>
        <path d="M30 0 L55 72 M48 0 L64 58" stroke={color} strokeWidth="9" strokeLinecap="square" />
        <path d="M90 0 L65 72 M72 0 L56 58" stroke={color} strokeWidth="9" strokeLinecap="square" opacity="0.75" />
        <path d="M39 0 L59 62 M81 0 L61 62" stroke="#FFFFFF" strokeWidth="2" opacity="0.55" />
        <circle cx="60" cy="102" r="40" fill="#C99A3D" />
        <circle cx="60" cy="102" r="34" fill={color} />
        <circle cx="60" cy="102" r="34" fill={`url(#${sheenId})`} />
        <defs>
          <radialGradient id={sheenId} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        {label ? (
          <text x="60" y="126" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFF7EA" fontFamily="var(--font-bricolage)">
            {label}
          </text>
        ) : null}
      </svg>
      <div className="absolute inset-x-0 top-[68%] grid -translate-y-1/2 place-items-center">
        <Emblem name={emblem} size={34} className="w-[28%] h-auto" />
      </div>
    </div>
  );
}
