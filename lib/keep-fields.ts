"use client";

import { startTransition, type FormEvent } from "react";

/**
 * onSubmit for forms with a file or many fields. React empties a form after `action=` runs, even when the
 * answer is an error; submitting by hand keeps what was typed, and the chosen file.
 */
export function keepFields(run: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => run(fd));
  };
}
