"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { nextSelection, type ChipMode } from "@/lib/filter-chips";
import { Icon } from "./Icon";
import type { IconName } from "./icon-paths";

export type ChipOption = { value: string; label: string; icon?: IconName };

type FilterChipsProps = {
  /** Accessible name for the group, e.g. "Event status". */
  label: string;
  options: readonly ChipOption[];
  mode?: ChipMode;
  /** Value of the catch-all chip, if the group has one (e.g. "all"). */
  allValue?: string;
  /** Controlled selection. Leave out to let the component keep its own state. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (next: string[]) => void;
  className?: string;
};

/** Filter chips (design 00): pill toggles; selected chips use pastel blue. */
export function FilterChips({
  label,
  options,
  mode = "multi",
  allValue,
  value,
  defaultValue = [],
  onChange,
  className,
}: FilterChipsProps) {
  const [internal, setInternal] = useState<readonly string[]>(defaultValue);
  const selected = value ?? internal;

  function handleClick(clicked: string) {
    const next = nextSelection(selected, clicked, { mode, allValue });
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-2.5", className)}>
      {options.map((option) => {
        const on = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => handleClick(option.value)}
            className={cn(
              "inline-flex h-[38px] items-center gap-2 rounded-full px-4 text-[14px] whitespace-nowrap transition-colors",
              option.icon && "pl-3.5",
              on
                ? "bg-pastel font-semibold text-ink"
                : "border border-line bg-white font-medium text-ink-2 hover:border-pastel-deep hover:text-ink",
            )}
          >
            {option.icon ? <Icon name={option.icon} size={16} strokeWidth={2} /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
