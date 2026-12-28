import Image from "next/image";
import { SpecialMedal } from "@/components/medal/MedalArt";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { schema } from "@/db";
import { cn } from "@/lib/cn";
import type { Run } from "@/lib/dashboard/data";
import { deadlineOrFinish, RUN_STEPS, runAction, runBadge, type ProofStatus } from "@/lib/dashboard/rules";
import { specialMedal } from "@/lib/events";
import { formatDateOnly, formatDay } from "@/lib/format";

type EventInfo = Pick<typeof schema.events.$inferSelect, "slug" | "title">;
type RegionInfo = Pick<typeof schema.regions.$inferSelect, "tint" | "medalFrontUrl"> | null;

export const ACTIVITY_WORD: Record<string, string> = { run: "run", walk: "walk", cycle: "ride" };

/** The medal on its tinted square. */
export function MedalTile({ event, region, size = 96 }: { event: EventInfo; region: RegionInfo; size?: number }) {
  return (
    <div
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-input"
      style={{ width: size, height: size, backgroundColor: region?.tint ?? specialMedal(event.slug).tint }}
    >
      {region ? (
        <Image src={region.medalFrontUrl} alt="" fill sizes={`${size}px`} className="object-contain p-2" />
      ) : (
        <SpecialMedal slug={event.slug} title={event.title} className="h-[84%] w-[67%]" />
      )}
    </div>
  );
}

/** Registered, Run it, Submit proof, Verified, Shipped, Delivered. */
export function StatusStepper({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-6">
      {RUN_STEPS.map((label, i) => {
        const done = i < current;
        return (
          <li key={label} aria-current={i === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {i > 0 ? <span aria-hidden className={cn("absolute top-4 right-[calc(50%+16px)] h-px w-[calc(100%-32px)]", i <= current ? "bg-ink" : "bg-line")} /> : null}
            <span
              className={cn(
                "relative grid size-8 place-items-center rounded-full border-2",
                done ? "border-ink bg-ink text-white" : i === current ? "border-ink bg-pastel" : "border-line bg-white",
              )}
            >
              {done ? <Icon name="check" size={16} strokeWidth={2.4} /> : null}
            </span>
            <span className={cn("text-[11px] leading-4 sm:text-[13px]", i <= current ? "font-semibold text-ink" : "text-ink-2")}>
              {label}
              {done ? <span className="sr-only">, done</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const PROOF_BADGES: Record<ProofStatus, { tone: "review" | "approved" | "attention"; label: string }> = {
  in_review: { tone: "review", label: "In review" },
  approved: { tone: "approved", label: "Approved" },
  needs_clearer_photo: { tone: "attention", label: "Needs a clearer photo" },
  rejected: { tone: "attention", label: "Not accepted" },
};
export function ProofBadge({ status }: { status: ProofStatus }) {
  return <Badge tone={PROOF_BADGES[status].tone}>{PROOF_BADGES[status].label}</Badge>;
}

export function RunActionButton({ run, now }: { run: Run; now: Date }) {
  const classes = "w-full lg:w-auto";
  switch (runAction(run, now)) {
    case "submit":
      return (
        <Button href={`/dashboard/proof/${run.id}`} size="sm" className={classes}>
          Submit proof
        </Button>
      );
    case "track":
      return (
        <Button href="/dashboard/shipments" size="sm" variant="outline" className={classes}>
          Track
        </Button>
      );
    case "certificate":
      return (
        <Button href="/dashboard/certificates" size="sm" variant="outline" icon="download" className={classes}>
          Certificate
        </Button>
      );
    default:
      return null;
  }
}

const COLUMNS = "lg:grid-cols-[minmax(0,2.4fr)_1fr_1.1fr_1.5fr_1.6fr_150px]";

/** My runs: a table on wide screens, stacked cards on phones. */
export function RunsTable({ runs, now }: { runs: readonly Run[]; now: Date }) {
  return (
    <div role="table" aria-label="My runs">
      <div role="row" className={cn("hidden gap-4 border-b border-line pb-3 text-[13px] font-semibold text-ink-2 lg:grid", COLUMNS)}>
        {["Event", "Distance", "Registered", "Deadline or finish", "Status", ""].map((h, i) => (
          <span key={i} role="columnheader">
            {h || <span className="sr-only">Action</span>}
          </span>
        ))}
      </div>
      {runs.map((run) => {
        const badge = runBadge(run, now);
        return (
          <div key={run.id} role="row" className={cn("grid items-center gap-x-4 gap-y-1.5 border-b border-line py-4 text-[14px] last:border-b-0", COLUMNS)}>
            <span role="cell" className="text-[15px] font-semibold">
              {run.event.title}
            </span>
            <span role="cell">
              {run.distanceKm} km {ACTIVITY_WORD[run.registration.activity]}
            </span>
            <span role="cell" className="text-ink-2">
              <span className="lg:hidden">Registered </span>
              {run.registration.startDate ? formatDay(run.registration.createdAt) : ""}
            </span>
            <span role="cell" className="text-ink-2">
              {deadlineOrFinish(run)}
            </span>
            <span role="cell">
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </span>
            <span role="cell" className="mt-2 lg:mt-0 lg:justify-self-end">
              <RunActionButton run={run} now={now} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ProofList({ runs, limit }: { runs: readonly Run[]; limit?: number }) {
  const rows = runs
    .flatMap((run) => run.proofRows.map((proof) => ({ run, proof })))
    .sort((a, b) => b.proof.createdAt.getTime() - a.proof.createdAt.getTime())
    .slice(0, limit);
  if (rows.length === 0) return <p className="text-[14px] text-ink-2">Nothing sent yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {rows.map(({ run, proof }) => (
        <li key={proof.id} className="flex flex-col gap-1 py-3 text-[14px]">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="font-semibold">
              {run.region?.name ?? run.event.title}, {Number(proof.claimedDistanceKm)} km
            </span>
            <span className="text-ink-2">
              {proof.kind === "link" ? "Activity link" : "Screenshot"}, {formatDateOnly(proof.activityDate)}
            </span>
            <ProofBadge status={proof.status} />
          </div>
          {proof.reason && proof.status !== "approved" ? <p className="text-ink-2">Reviewer: {proof.reason}</p> : null}
        </li>
      ))}
    </ul>
  );
}
