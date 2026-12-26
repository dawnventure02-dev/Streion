import type { Metadata } from "next";
import { AuthLink, LogInForm } from "@/components/auth/AuthForms";
import { AuthHeading, GoogleSignIn } from "@/components/auth/AuthPage";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Log in" };

/** Design 08b. */
export default function LogInPage() {
  return (
    <>
      <AuthHeading title="Welcome back">Log in to see your runs and your board.</AuthHeading>
      <GoogleSignIn />
      <LogInForm />
      <AuthLink href="/login/code" className={buttonClasses("outline", "lg", "w-full")}>
        <Icon name="phone" size={22} strokeWidth={2} />
        Log in with a one-time code
      </AuthLink>
      <p className="mt-8 text-[16px] text-ink-2">
        New here?{" "}
        <AuthLink href="/signup" className="font-semibold text-link underline underline-offset-2">
          Create an account
        </AuthLink>
      </p>
    </>
  );
}
