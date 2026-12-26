import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink, ForgotPasswordForm } from "@/components/auth/AuthForms";
import { AuthHeading } from "@/components/auth/AuthPage";

export const metadata: Metadata = { title: "Reset your password" };

/** No design: 08b's style. */
export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <>
      <AuthHeading title="Reset your password">Enter the email you signed up with. We’ll send a link to choose a new password.</AuthHeading>
      <Suspense fallback={null}>
        <ExpiredLink searchParams={searchParams} />
      </Suspense>
      <ForgotPasswordForm />
      <p className="mt-6 text-[16px] text-ink-2">
        Remembered it?{" "}
        <AuthLink href="/login" className="font-semibold text-link underline underline-offset-2">
          Log in
        </AuthLink>
      </p>
    </>
  );
}

async function ExpiredLink({ searchParams }: Pick<PageProps<"/forgot-password">, "searchParams">) {
  const { link } = await searchParams;
  if (link !== "expired") return null;
  return (
    <p role="alert" className="mb-6 rounded-input bg-peach-light px-4 py-3 text-small text-ink">
      That link has expired or was already used. Ask for a new one below.
    </p>
  );
}
