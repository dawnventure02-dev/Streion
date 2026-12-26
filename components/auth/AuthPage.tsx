import type { ReactNode } from "react";
import { continueWithGoogle } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { googleEnabled } from "@/lib/auth/config";
import { NextHidden } from "./AuthForms";

/** Heading block shared by the sign-up, log-in and code pages. */
export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-heading text-[36px] leading-[42px] font-bold tracking-[-1.1px] text-ink sm:text-[44px] sm:leading-[50px]">{title}</h1>
      {children ? <p className="mt-3 text-[18px] leading-7 text-ink-2">{children}</p> : null}
    </div>
  );
}

/** "Continue with Google" and the "or" rule. Hidden until Google is set up (AUTH_GOOGLE_ENABLED). */
export function GoogleSignIn() {
  if (!googleEnabled()) return null;
  return (
    <>
      <form action={continueWithGoogle}>
        <NextHidden />
        <Button type="submit" variant="outline" size="lg" icon="user" className="w-full">
          Continue with Google
        </Button>
      </form>
      <div className="my-6 flex items-center gap-4 text-small text-ink-2" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}
