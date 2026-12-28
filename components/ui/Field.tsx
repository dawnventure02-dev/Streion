import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import type { IconName } from "./icon-paths";

/*
 * Form fields (design 00, "Form fields"): label above, 52 px box, 14 px corners.
 * Focus = 2 px link-blue edge plus a soft pastel halo. Errors say what went wrong and how to fix it.
 */

// Border colour is set once per state (below), never stacked: two border-colour utilities on one
// element resolve by stylesheet order, not class order.
const box =
  "group relative flex h-[52px] items-center gap-2.5 rounded-input border-[1.2px] bg-white px-4 " +
  "transition-shadow focus-within:outline-3 focus-within:outline-offset-[2px] focus-within:outline-pastel";

const borderDefault = "border-line focus-within:border-link focus-within:shadow-[inset_0_0_0_1px_var(--color-link)]";
const borderError = "border-error focus-within:shadow-[inset_0_0_0_1px_var(--color-error)]";
const borderForcedFocus = "border-link shadow-[inset_0_0_0_1px_var(--color-link)] outline-3 outline-offset-[2px] outline-pastel";

const control =
  "h-full w-full min-w-0 bg-transparent text-[16px] text-ink placeholder:text-ink-3 focus:outline-none " +
  "disabled:cursor-not-allowed disabled:text-muted-ink";

type FieldFrameProps = {
  id: string;
  label: ReactNode;
  icon?: IconName;
  error?: string;
  hint?: string;
  /** Styleguide only: show the focus look without focus. */
  forceFocus?: boolean;
  className?: string;
  trailing?: ReactNode;
  children: ReactNode;
};

function FieldFrame({ id, label, icon, error, hint, forceFocus, className, trailing, children }: FieldFrameProps) {
  const messageId = `${id}-message`;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[14px] leading-5 font-semibold text-ink">
        {label}
      </label>
      <div className={cn(box, error ? borderError : forceFocus ? borderForcedFocus : borderDefault)}>
        {icon ? (
          <Icon
            name={icon}
            size={20}
            strokeWidth={1.8}
            className="text-ink-3 group-has-[input:not(:placeholder-shown)]:text-ink-2"
          />
        ) : null}
        {children}
        {trailing}
      </div>
      {error ? (
        <p id={messageId} className="text-caption text-error-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-caption text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: ReactNode;
  icon?: IconName;
  error?: string;
  hint?: string;
  forceFocus?: boolean;
  id?: string;
  /** Inside the box, after the input (e.g. a show-password button). */
  trailing?: ReactNode;
};

export function Field({ label, icon, error, hint, forceFocus, className, id, trailing, ...inputProps }: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldFrame id={fieldId} label={label} icon={icon} error={error} hint={hint} forceFocus={forceFocus} className={className} trailing={trailing}>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-message` : undefined}
        // An empty placeholder keeps :placeholder-shown working for the icon colour.
        placeholder={inputProps.placeholder ?? " "}
        {...inputProps}
        className={control}
      />
    </FieldFrame>
  );
}

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & {
  label: ReactNode;
  options: readonly { value: string; label: string }[];
  error?: string;
  hint?: string;
  id?: string;
};

export function SelectField({ label, options, error, hint, className, id, ...selectProps }: SelectFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldFrame
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      className={className}
      trailing={<Icon name="chev-down" size={20} strokeWidth={1.8} className="pointer-events-none text-ink-2" />}
    >
      <select
        // After a form reset, browsers go back to the option that was first rendered. A new key makes the new default count.
        key={String(selectProps.defaultValue)}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${fieldId}-message` : undefined}
        {...selectProps}
        className={cn(control, "appearance-none")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}
