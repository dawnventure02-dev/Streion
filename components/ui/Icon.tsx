import { cn } from "@/lib/cn";
import { emblemPaths, iconPaths, type EmblemName, type IconName } from "./icon-paths";

type IconProps = {
  name: IconName;
  /** Rendered size in px. The artwork is drawn on a 24 px grid. */
  size?: number;
  /** Stroke in grid units: 1.75 at 24 px, the design uses 2 inside 20 px buttons and 1.8 in fields. */
  strokeWidth?: number;
  /** Give a title only when the icon carries meaning on its own (no visible text next to it). */
  title?: string;
  className?: string;
};

export function Icon({ name, size = 24, strokeWidth = 1.75, title, className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
    >
      {title ? <title>{title}</title> : null}
      {iconPaths[name]}
    </svg>
  );
}

type EmblemProps = {
  name: EmblemName;
  size?: number;
  className?: string;
};

/** Small region and festival emblems, drawn in cream on a coloured tile by the caller. */
export function Emblem({ name, size = 40, className }: EmblemProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="#FFF7EA"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("shrink-0", className)}
    >
      {emblemPaths[name]}
    </svg>
  );
}
