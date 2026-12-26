import type { Metadata } from "next";
import { AuthLink, CodeRequestForm } from "@/components/auth/AuthForms";
import { AuthHeading } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Log in with a code" };

/** No design: 08b's style. Codes go by email until an SMS provider is set up (DLT). */
export default function CodeLogInPage() {
  return (
    <>
      <AuthHeading title="Log in with a code">We’ll email you a 6-digit code. No password needed.</AuthHeading>
      <CodeRequestForm />
      <p className="mt-6 text-[16px] text-ink-2">
        <AuthLink href="/login" className="font-semibold text-link underline underline-offset-2">
          Log in with your password
        </AuthLink>
      </p>
    </>
  );
}
