import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProofForm } from "@/components/dashboard/ProofForm";
import { ACTIVITY_WORD, MedalTile, ProofList } from "@/components/dashboard/RunParts";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadRuns } from "@/lib/dashboard/data";
import { daysLeftText, isFinished } from "@/lib/dashboard/rules";
import { istDate } from "@/lib/event-status";
import { formatDateOnly, formatDateRange, formatDay } from "@/lib/format";
import { canSubmitProof } from "@/lib/proofs/rules";
import { uploadsEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "Submit proof", robots: { index: false } };

type Props = PageProps<"/dashboard/proof/[registrationId]">;

export default function ProofPage({ params }: Props) {
  return (
    <>
      <PageTitle title="Submit proof" />
      <Suspense fallback={<PageLoading />}>
        <Proof params={params} />
      </Suspense>
    </>
  );
}

async function Proof({ params }: Pick<Props, "params">) {
  const { registrationId } = await params;
  const user = await requireUser(`/dashboard/proof/${registrationId}`);
  const run = (await loadRuns(await getDb(), user.id)).find((r) => r.id === registrationId);
  if (!run) notFound();
  const now = new Date();
  const today = istDate(now);
  const started = today >= run.runWindowStart;
  const open = canSubmitProof(run, now);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <Panel>
          <div className="mb-7 flex items-center gap-5">
            <MedalTile event={run.event} region={run.region} size={80} />
            <div className="min-w-0">
              <h2 className="text-h4">{run.event.title}</h2>
              <p className="text-[14px] text-ink-2">
                {run.distanceKm} km {ACTIVITY_WORD[run.registration.activity]}, {formatDateRange(run.runWindowStart, run.runWindowEnd)}
              </p>
              {open && run.proofDeadline ? (
                <p className="mt-1 text-[14px] font-semibold text-rust">
                  Send it by {formatDay(run.proofDeadline)}, 11:59 pm IST ({daysLeftText(run.proofDeadline, now).toLowerCase()}
                  {istDate(run.proofDeadline) === today ? "" : " left"})
                </p>
              ) : null}
            </div>
          </div>
          {open && started ? (
            <ProofForm registrationId={run.id} minDate={run.runWindowStart} maxDate={today < run.runWindowEnd ? today : run.runWindowEnd} uploads={uploadsEnabled()} />
          ) : (
            <>
              <p className="text-ink-2">
                {isFinished(run)
                  ? "Your proof is approved. There’s nothing more to send."
                  : open
                    ? `Your run starts on ${formatDateOnly(run.runWindowStart)}. Come back here once you’ve covered your distance.`
                    : "The deadline for this run has passed, so it no longer takes proof."}
              </p>
              <Button href="/dashboard/runs" variant="outline" size="sm" className="mt-5">
                See my runs
              </Button>
            </>
          )}
        </Panel>
        <Panel title="Sent for this run">
          <ProofList runs={[run]} />
        </Panel>
      </div>
      <Panel title="Your proof must show">
        <ul className="flex flex-col gap-3 text-[15px]">
          {["The distance. It can be split across several activities.", "A date inside the run window.", "Your name or profile, matching your Streion account."].map((t) => (
            <li key={t} className="flex gap-3">
              <Icon name="check" size={18} strokeWidth={2.2} className="mt-1 shrink-0 text-mint-dark" />
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[14px] leading-5 text-ink-2">A person checks every activity. Only our reviewers can see your screenshots, and we delete them 12 months after your run is approved.</p>
      </Panel>
    </div>
  );
}
