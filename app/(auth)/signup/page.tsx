import type { Metadata } from "next";
import Link from "next/link";
import { AuthLink, SignUpForm } from "@/components/auth/AuthForms";
import { AuthHeading, GoogleSignIn } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Create your account" };

/** Design 08a. */
export default function SignUpPage() {
  return (
    <>
      <AuthHeading title="Create your account">It takes a minute. You’ll need it to log your runs.</AuthHeading>
      <GoogleSignIn />
      <SignUpForm />
      <p className="mt-2 text-small text-ink-2">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
          Privacy policy
        </Link>
        .
      </p>
      <p className="mt-6 text-[16px] text-ink-2">
        Already have an account?{" "}
        <AuthLink href="/login" className="font-semibold text-link underline underline-offset-2">
          Log in
        </AuthLink>
      </p>
    </>
  );
}
