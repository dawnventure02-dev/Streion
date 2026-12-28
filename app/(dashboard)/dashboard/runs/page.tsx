import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RunsTable } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { loadRuns } from "@/lib/dashboard/data";
import { isActive, isFinished } from "@/lib/dashboard/rules";

export const metadata: Metadata = { title: "My runs", robots: { index: false } };

export default function RunsPage({ searchParams }: PageProps<"/dashboard/runs">) {
  return (
    <>
      <PageTitle title="My runs" />
      <Suspense fallback={<PageLoading />}>
        <Runs searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Runs({ searchParams }: Pick<PageProps<"/dashboard/runs">, "searchParams">) {
  const user = await requireUser("/dashboard/runs");
  const { show } = await searchParams;
  const runs = await loadRuns(await getDb(), user.id);
  if (runs.length === 0) {
    return (
      <Empty title="No runs yet" action={<Button href="/events">Find a run</Button>}>
        The runs you register for show here, with their deadline and status.
      </Empty>
    );
  }
  const tabs = [
    { key: "all", label: "All", runs },
    { key: "registered", label: "Registered", runs: runs.filter(isActive) },
    { key: "completed", label: "Completed", runs: runs.filter(isFinished) },
  ];
  const current = tabs.find((t) => t.key === show) ?? tabs[0];
  return (
    <Panel>
      <nav aria-label="Filter runs" className="mb-6 flex flex-wrap gap-2.5">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "all" ? "/dashboard/runs" : `/dashboard/runs?show=${t.key}`}
            aria-current={t === current ? "page" : undefined}
            className={cn("inline-flex h-[38px] items-center rounded-full px-4 text-[14px]", t === current ? "bg-pastel font-semibold" : "border border-line bg-white font-medium text-ink-2 hover:text-ink")}
          >
            {t.label} {t.runs.length}
          </Link>
        ))}
      </nav>
      {current.runs.length ? <RunsTable runs={current.runs} now={new Date()} /> : <p className="py-6 text-ink-2">Nothing here yet.</p>}
    </Panel>
  );
}
