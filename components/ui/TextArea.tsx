import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** A text box for longer answers, matching Field. */
export function TextArea({ label, error, hint, className, rows = 4, ...props }: Omit<ComponentProps<"textarea">, "id"> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[14px] leading-5 font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        {...props}
        className={cn(
          "rounded-input border-[1.2px] bg-white px-4 py-3 text-[16px] leading-6 focus:outline-3 focus:outline-offset-2 focus:outline-pastel",
          error ? "border-error" : "border-line focus:border-link",
        )}
      />
      {error || hint ? (
        <p id={`${id}-message`} className={cn("text-caption", error ? "text-error-ink" : "text-ink-2")}>
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}
