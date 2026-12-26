import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { initials } from "@/lib/auth-rules";

/*
 * Right side of the header. Logged out: Log in + Join a run. Logged in: My dashboard + avatar.
 * Reads the session, so the header renders it inside <Suspense> with the logged-out version as
 * the fallback: the prerendered shell stays the same for everyone.
 */

export function LoggedOutActions() {
  return (
    <>
      <Link href="/login" className="rounded-sm text-[15px] font-semibold text-ink hover:text-link">
        Log in
      </Link>
      <Button href="/events" size="sm">
        Join a run
      </Button>
    </>
  );
}

export async function AccountActions() {
  const user = await getCurrentUser();
  if (!user) return <LoggedOutActions />;
  return (
    <>
      <Link href="/dashboard" className="rounded-sm text-[15px] font-semibold text-ink hover:text-link">
        My dashboard
      </Link>
      <Link
        href="/dashboard"
        aria-label={`${user.fullName}: open your dashboard`}
        className="grid size-10 place-items-center rounded-full bg-pastel text-[14px] font-bold text-ink hover:brightness-95"
      >
        {initials(user.fullName)}
      </Link>
    </>
  );
}

const mobileButton = "inline-flex h-12 flex-1 items-center justify-center rounded-full font-semibold";

export function LoggedOutMobileActions() {
  return (
    <>
      <Link href="/login" className={`${mobileButton} border-[1.2px] border-line`}>
        Log in
      </Link>
      <Link href="/events" className={`${mobileButton} bg-ink text-white`}>
        Join a run
      </Link>
    </>
  );
}

export async function MobileAccountActions() {
  const user = await getCurrentUser();
  if (!user) return <LoggedOutMobileActions />;
  return (
    <>
      <Link href="/dashboard" className={`${mobileButton} border-[1.2px] border-line`}>
        My dashboard
      </Link>
      <Link href="/events" className={`${mobileButton} bg-ink text-white`}>
        Join a run
      </Link>
    </>
  );
}
