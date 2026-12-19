import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Status badges (design 00, "Chips and badges"). Tones are named by meaning, not colour,
 * so event and proof statuses map onto them in one place.
 */
export type BadgeTone =
  | "open" // Open now
  | "limited" // Limited
  | "soon" // Coming soon
  | "date" // Opens Feb 2027
  | "dateOnColor" // the same, on a tinted card top (no outline)
  | "review" // In review
  | "approved" // Approved
  | "attention" // Needs a clearer photo
  | "count" // 4 of 8
  | "sample"; // Sample content

const tones: Record<BadgeTone, string> = {
  open: "bg-mint text-ink",
  limited: "bg-peach text-ink",
  soon: "bg-mist text-ink",
  date: "bg-white text-ink outline outline-line outline-offset-1",
  dateOnColor: "bg-white text-ink",
  review: "bg-pastel text-ink",
  approved: "bg-mint text-mint-dark",
  attention: "bg-peach-light text-rust",
  count: "bg-west-tint text-ink",
  sample: "bg-mist text-ink-2",
};

export function Badge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center rounded-full px-2.5 text-[12px] leading-none font-bold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
