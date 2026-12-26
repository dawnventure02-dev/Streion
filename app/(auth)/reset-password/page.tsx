import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/AuthForms";
import { AuthHeading } from "@/components/auth/AuthPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

/** No design: 08b's style. Reached from the reset link, which signs the runner in first. */
export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Choose a new password" />
      <Suspense fallback={<p className="text-ink-2">Loading…</p>}>
        <ResetForUser />
      </Suspense>
    </>
  );
}

async function ResetForUser() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p className="text-[18px] leading-7 text-ink-2">
        Open the link in your email to get here, or{" "}
        <Link href="/forgot-password" className="font-semibold text-link underline underline-offset-2">
          ask for a new link
        </Link>
        .
      </p>
    );
  }
  return (
    <>
      <p className="-mt-4 mb-8 text-[18px] leading-7 text-ink-2">
        For <strong className="font-semibold break-all text-ink">{user.email}</strong>.
      </p>
      <ResetPasswordForm />
    </>
  );
}
