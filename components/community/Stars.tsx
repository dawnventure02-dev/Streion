import { cn } from "@/lib/cn";

const STAR = "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z";

export function StarShape({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={cn("shrink-0", on ? "fill-[#E0A030]" : "fill-line")}>
      <path d={STAR} />
    </svg>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarShape key={n} on={n <= Math.round(value)} />
      ))}
    </span>
  );
}
