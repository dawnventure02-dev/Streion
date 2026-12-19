import Link from "next/link";
import { cn } from "@/lib/cn";

/** The sunrise mark: a sun rising over two lines of water, inside a 34 px disc. */
export function LogoMark({ tone = "dark", size = 34 }: { tone?: "dark" | "light"; size?: number }) {
  const disc = tone === "dark" ? "#13203B" : "#FFFFFF";
  const water = tone === "dark" ? "#B8DBF7" : "#7FB4E3";
  return (
    <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden className="shrink-0">
      <circle cx="17" cy="17" r="17" fill={disc} />
      <path d="M7.7 21.8 A9.4 9.4 0 0 1 26.3 21.8 Z" fill="#FFC8AA" />
      <line x1="4.8" y1="21.8" x2="29.2" y2="21.8" stroke={water} strokeWidth="2.2" strokeLinecap="round" />
      <line x1="9.9" y1="26.9" x2="24.1" y2="26.9" stroke={water} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mark + wordmark. `tone="light"` is for dark backgrounds such as the footer. */
export function Logo({ tone = "dark", href = "/", className }: { tone?: "dark" | "light"; href?: string | null; className?: string }) {
  const content = (
    <>
      <LogoMark tone={tone} />
      <span
        className={cn(
          "font-heading text-[24px] leading-none font-bold tracking-[-0.6px]",
          tone === "dark" ? "text-ink" : "text-white",
        )}
      >
        Streion
      </span>
    </>
  );
  const classes = cn("inline-flex items-center gap-2.5", className);
  return href === null ? (
    <span className={classes}>{content}</span>
  ) : (
    <Link href={href} className={cn(classes, "rounded-md")} aria-label="Streion home">
      {content}
    </Link>
  );
}
