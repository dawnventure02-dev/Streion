import { REGIONS } from "@/lib/regions";
import { cn } from "@/lib/cn";

/** "2 of 8 collected": the count, a bar and one dot per region (design 00, "The board"). */
export function ProgressCard({
  collected,
  label = "Your board",
  tone = "light",
  className,
}: {
  collected: readonly number[];
  label?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const have = new Set(collected);
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "w-[300px] max-w-full rounded-[20px] px-5 pt-4 pb-5",
        dark ? "bg-[#1E2E52] text-white" : "border border-line bg-white text-ink shadow-[0_12px_30px_-18px_rgba(19,32,59,0.35)]",
        className,
      )}
    >
      <p className={cn("text-[14px] leading-5 font-semibold", dark ? "text-night-ink" : "text-ink-2")}>{label}</p>
      <p className="mt-1 font-heading text-[22px] leading-7 font-bold">{have.size} of 8 collected</p>
      <div
        className={cn("mt-3 h-2.5 overflow-hidden rounded-full", dark ? "bg-[#2B3D66]" : "bg-mist")}
        role="progressbar"
        aria-label="Medals collected"
        aria-valuemin={0}
        aria-valuemax={8}
        aria-valuenow={have.size}
      >
        <div className="h-full rounded-full bg-pastel-deep" style={{ width: `${(have.size / 8) * 100}%` }} />
      </div>
      <ul className="mt-3 flex justify-between" aria-hidden>
        {REGIONS.map((r) => (
          <li
            key={r.slug}
            className={cn("size-2.5 rounded-full", !have.has(r.number) && (dark ? "bg-[#2B3D66]" : "bg-line"))}
            style={have.has(r.number) ? { backgroundColor: r.color } : undefined}
          />
        ))}
      </ul>
    </div>
  );
}
