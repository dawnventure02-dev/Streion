"use client";

import { useActionState } from "react";
import { remindMe } from "@/app/(dashboard)/actions";
import { Button } from "@/components/ui/Button";

export function RemindMe({ slug }: { slug: string }) {
  const [message, action, pending] = useActionState<string | null>(remindMe.bind(null, slug), null);
  return (
    <form action={action}>
      {message ? (
        <p role="status" className="text-[14px] font-semibold">
          {message}
        </p>
      ) : (
        <Button type="submit" size="sm" disabled={pending} className="w-full">
          Remind me
        </Button>
      )}
    </form>
  );
}
