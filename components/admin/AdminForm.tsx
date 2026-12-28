"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export type AdminState = { ok: boolean; message: string } | null;

/**
 * Wraps any fields with a submit button and the action's answer. It submits by hand rather than through
 * `action=`, because React would empty the form after a failed save.
 */
export function AdminForm({
  action,
  submit,
  variant = "primary",
  confirm,
  className,
  children,
}: {
  action: (prev: AdminState, fd: FormData) => Promise<AdminState>;
  submit: string;
  variant?: ButtonVariant;
  /** Asked before anything that can't be undone. */
  confirm?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [state, run, pending] = useActionState<AdminState, FormData>(action, null);
  return (
    <form
      noValidate
      className={cn("flex flex-col gap-4", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant={variant} disabled={pending}>
          {pending ? "Saving…" : submit}
        </Button>
        {state ? (
          <p role="status" className={cn("text-small", state.ok ? "text-mint-dark" : "text-error-ink")}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function TextArea({ label, name, defaultValue, rows = 4 }: { label: string; name: string; defaultValue?: string; rows?: number }) {
  return (
    <label className="flex flex-col gap-2 text-[14px] leading-5 font-semibold">
      {label}
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={rows}
        className="rounded-input border-[1.2px] border-line bg-white px-4 py-3 text-[16px] leading-6 font-normal focus:border-link focus:outline-3 focus:outline-offset-2 focus:outline-pastel"
      />
    </label>
  );
}
