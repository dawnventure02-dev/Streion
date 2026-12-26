import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VerifyForm } from "@/components/auth/AuthForms";
import { AuthHeading } from "@/components/auth/AuthPage";
import { getPending } from "@/lib/auth";

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } };

/** No design: 08b's style. The email comes from a short-lived cookie set by the previous form. */
export default function VerifyPage() {
  return (
    <>
      <AuthHeading title="Check your email" />
      <Suspense fallback={<p className="mb-8 h-14 text-[18px] leading-7 text-ink-2">Loading…</p>}>
        <SentTo />
      </Suspense>
      <VerifyForm />
      <p className="mt-8 text-[16px] text-ink-2">
        Wrong email?{" "}
        <Link href="/signup" className="font-semibold text-link underline underline-offset-2">
          Start again
        </Link>
      </p>
    </>
  );
}

async function SentTo() {
  const pending = await getPending();
  if (!pending) {
    return (
      <p className="mb-8 text-[18px] leading-7 text-ink-2">
        This page has expired.{" "}
        <Link href="/login" className="font-semibold text-link underline underline-offset-2">
          Log in
        </Link>{" "}
        to get a new code.
      </p>
    );
  }
  return (
    <p className="mb-8 text-[18px] leading-7 text-ink-2">
      We sent a 6-digit code to <strong className="font-semibold break-all text-ink">{pending.email}</strong>.{" "}
      {pending.purpose === "signup" ? "Enter it to confirm your account. If you already have one, log in instead." : "Enter it to log in."}
    </p>
  );
}
