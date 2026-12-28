"use client";

import { useActionState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { keepFields } from "@/lib/keep-fields";

export type AdminState = { ok: boolean; message: string } | null;

/**
 * Wraps any fields with a submit button and the action's answer. A failed save keeps what was typed.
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
      onSubmit={keepFields((fd) => {
        if (!confirm || window.confirm(confirm)) run(fd);
      })}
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
