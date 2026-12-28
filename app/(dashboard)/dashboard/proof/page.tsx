import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RunsTable } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadRuns } from "@/lib/dashboard/data";
import { runAction } from "@/lib/dashboard/rules";

export const metadata: Metadata = { title: "Submit proof", robots: { index: false } };

/** With one run waiting for proof, go straight to it. */
export default function ProofIndexPage() {
  return (
    <>
      <PageTitle title="Submit proof">Choose the run you’ve finished.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Choose />
      </Suspense>
    </>
  );
}

async function Choose() {
  const user = await requireUser("/dashboard/proof");
  const now = new Date();
  const waiting = (await loadRuns(await getDb(), user.id)).filter((r) => runAction(r, now) === "submit");
  if (waiting.length === 1) redirect(`/dashboard/proof/${waiting[0].id}`);
  if (waiting.length === 0) {
    return (
      <Empty title="No run needs proof right now" action={<Button href="/dashboard/runs">See my runs</Button>}>
        You can send proof from the first day of a run’s window until your deadline.
      </Empty>
    );
  }
  return (
    <Panel>
      <RunsTable runs={waiting} now={now} />
    </Panel>
  );
}
