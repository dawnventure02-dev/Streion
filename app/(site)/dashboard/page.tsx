import type { Metadata } from "next";
import { Suspense } from "react";
import { logOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { requireUser } from "@/lib/auth";
import { greeting } from "@/lib/auth-rules";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

/**
 * Protected: logged-out visitors go to /login?next=/dashboard (proxy.ts does it early, requireUser
 * makes sure). Step 7 replaces this with design 10.
 */
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="mx-auto w-full max-w-content px-5 py-12 xl:px-0">
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <Welcome searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Welcome({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser("/dashboard");
  const { password } = await searchParams;
  return (
    <section className="flex flex-col gap-6">
      {password === "updated" ? (
        <p role="status" className="w-fit rounded-input bg-mint px-4 py-3 text-small text-mint-dark">
          Your password is changed.
        </p>
      ) : null}
      <div>
        <h1 className="font-heading text-[36px] leading-[42px] font-bold tracking-[-1px] sm:text-[44px] sm:leading-[50px]">
          {greeting(new Date())}, {user.fullName.split(" ")[0]}
        </h1>
        <p className="mt-2 text-ink-2">
          Logged in as <span className="break-all">{user.email}</span>. Your runs, proof and medal deliveries will show here.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button href="/events">Find a run</Button>
        <form action={logOut}>
          <Button type="submit" variant="outline" icon="logout">
            Log out
          </Button>
        </form>
      </div>
    </section>
  );
}
