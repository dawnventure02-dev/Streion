import { BOARD_VIEWBOX as VB, MEDAL_FRONT_BOX } from "@/lib/medal-geometry";
import { medalFront, REGIONS } from "@/lib/regions";
import { cn } from "@/lib/cn";

/**
 * The Sunrise to Starlight board: the empty board with each collected medal front placed in its slot.
 * Medal files are drawn in the board's own coordinates, so each sits at its viewBox (lib/medal-geometry.ts).
 */
export function Board({ collected = [], complete = false, className }: { collected?: readonly number[]; complete?: boolean; className?: string }) {
  const pieces = complete ? [] : [...new Set(collected)].filter((n) => MEDAL_FRONT_BOX[n]).sort();
  const label = complete
    ? "The complete Sunrise to Starlight board"
    : `The Sunrise to Starlight board with ${pieces.length} of 8 medals: ${
        pieces.map((n) => REGIONS[n - 1].name).join(", ") || "none yet"
      }`;
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.width} ${VB.height}`} role="img" aria-label={label} className={cn("block h-auto w-full", className)}>
      <image href={complete ? "/medals/board-complete.svg" : "/medals/board-empty.svg"} x={VB.x} y={VB.y} width={VB.width} height={VB.height} />
      {pieces.map((n) => {
        const box = MEDAL_FRONT_BOX[n];
        return <image key={n} href={medalFront(n)} x={box.x} y={box.y} width={box.width} height={box.height} />;
      })}
    </svg>
  );
}
