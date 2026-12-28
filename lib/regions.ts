import type { EmblemName } from "@/components/ui/icon-paths";

/**
 * The eight Sunrise to Starlight regions, in board order (the number engraved on each piece).
 * Names follow the Season 1 calendar. The artwork still carries the earlier names (Northwest, Gangetic
 * Plains, West...) and numbers, so it needs a redraw before production. Slugs stay as they were.
 * Colours match the --color-<slug> and --color-<slug>-tint tokens in app/globals.css.
 * Step 2 moves the editable fields (tagline, states, dishes) into the `regions` table;
 * number, slug and colours stay fixed because the medal artwork depends on them.
 */
export type Region = {
  number: number;
  slug: string;
  name: string;
  color: string;
  tint: string;
  emblem: EmblemName;
};

export const REGIONS: readonly Region[] = [
  { number: 1, slug: "himalayas", name: "Himalayas", color: "#2F6DB5", tint: "#E1ECF8", emblem: "peaks" },
  { number: 2, slug: "northwest", name: "Desert and Rann", color: "#E2622D", tint: "#FCE6DC", emblem: "mirror" },
  { number: 3, slug: "gangetic-plains", name: "Northern Plains", color: "#EFA21E", tint: "#FDF0D6", emblem: "diya" },
  { number: 4, slug: "west", name: "Konkan and Sahyadri", color: "#1C9488", tint: "#DCF1EE", emblem: "train" },
  { number: 5, slug: "central", name: "Central Heartland", color: "#EE7A22", tint: "#FDEBDB", emblem: "bell" },
  { number: 6, slug: "east", name: "Eastern Shores", color: "#D02A35", tint: "#F9E0E1", emblem: "wheel" },
  { number: 7, slug: "northeast", name: "Northeast", color: "#8A4BB0", tint: "#EFE4F6", emblem: "leaf" },
  { number: 8, slug: "south", name: "South and Islands", color: "#C21D5C", tint: "#F8E0EA", emblem: "boat" },
];

export function medalFront(n: number): string {
  return `/medals/medal-${n}-front.svg`;
}

export function medalBack(n: number): string {
  return `/medals/medal-${n}-back.svg`;
}
