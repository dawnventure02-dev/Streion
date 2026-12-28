import type { ReactNode } from "react";

/** A tick box with its label to the right, and the error under it. */
export function Checkbox({ name, children, defaultChecked, error }: { name: string; children: ReactNode; defaultChecked?: boolean; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex cursor-pointer items-start gap-3 text-[16px] leading-6 text-ink">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-[5px] accent-ink"
        />
        <span>{children}</span>
      </label>
      {error ? <p className="pl-8 text-caption text-error-ink">{error}</p> : null}
    </div>
  );
}
