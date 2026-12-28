import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Board } from "@/components/board/Board";
import { ACTIVITY_WORD, MedalTile, ProofList, RunsTable, StatusStepper } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, Panel } from "@/components/dashboard/Shell";
import { ShipmentSteps, shipmentName } from "@/components/dashboard/ShipmentSteps";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { greeting, initials } from "@/lib/auth-rules";
import { cn } from "@/lib/cn";
import { loadCollected, loadRuns, loadShipments, type Run } from "@/lib/dashboard/data";
import { currentStep, daysLeftText, isActive, isWithUs, pickActive, runAction, windowPercent } from "@/lib/dashboard/rules";
import { formatDateOnly, formatDateRange, formatDay } from "@/lib/format";
import { hasBoard } from "@/lib/orders/orders";
import { REGIONS } from "@/lib/regions";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };

/** Dashboard overview (design 10). */
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser("/dashboard");
  const { password } = await searchParams;
  const db = await getDb();
  const now = new Date();
  const [runs, collected, shipments, boardBought] = await Promise.all([loadRuns(db, user.id), loadCollected(db, user.id), loadShipments(db, user.id), hasBoard(db, user.id)]);
  const active = pickActive(runs, now);
  const inProgress = new Set(runs.filter((r) => isActive(r) && r.region).map((r) => r.region!.number));
  const exclusive = runs.filter((r) => r.event.isExclusive);
  const next = active && !isWithUs(active) ? active : undefined;

  return (
    <div className="flex flex-col gap-6">
      {password === "updated" ? (
        <p role="status" className="w-fit rounded-input bg-mint px-4 py-3 text-small text-mint-dark">
          Your password is changed.
        </p>
      ) : null}
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-10 tracking-[-1px]">
            {greeting(now)}, {user.fullName.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[15px] text-ink-2">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(now)}</p>
        </div>
        <Link href="/dashboard/profile" className="grid size-12 shrink-0 place-items-center rounded-full bg-pastel text-[14px] font-bold hover:brightness-95">
          {initials(user.fullName)}
          <span className="sr-only"> Your profile</span>
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        <Stat icon="medal" label="Medals collected" value={`${collected.length}/8`} note="Sunrise to Starlight" />
        <Stat icon="route" label="Challenges in progress" value={`${inProgress.size}/8`} note={inProgress.size ? "Registered regions" : "None yet"} />
        <Stat icon="spark" label="Exclusive runs" value={String(exclusive.length)} note={exclusive[0]?.event.title ?? "None yet"} />
        <Stat
          icon="clock"
          label="Next proof deadline"
          value={next?.proofDeadline ? daysLeftText(next.proofDeadline, now) : "None"}
          note={next?.proofDeadline ? `${formatDay(next.proofDeadline)}, 11:59 pm IST` : "Nothing to send"}
          warm={Boolean(next)}
        />
      </div>

      {runs.length === 0 ? (
        <Empty title="Choose your first run" action={<Button href="/events">Find a run</Button>}>
          Register for a region, run it anywhere, and send your proof. Your medal and board piece show up here.
        </Empty>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
        <Panel
          title="Sunrise to Starlight"
          note={`${collected.length} of 8 regions collected`}
          action={
            <Link href="/collection" className="text-[14px] font-semibold text-link underline">
              View board
            </Link>
          }
        >
          <Board collected={collected} className="mx-auto max-w-[300px]" />
          <ul className="mx-auto mt-4 flex max-w-[330px] justify-between" aria-hidden>
            {REGIONS.map((r) => (
              <li key={r.slug} className={cn("size-4 rounded-full", !collected.includes(r.number) && "bg-line")} style={collected.includes(r.number) ? { backgroundColor: r.color } : undefined} />
            ))}
          </ul>
          {collected.length === 8 && !boardBought ? (
            <Button href="/checkout/board" className="mt-6 w-full">
              Get your board
            </Button>
          ) : null}
        </Panel>
        {active ? <ActiveRun run={active} now={now} /> : <NoActiveRun />}
      </div>

      {runs.length ? (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Panel title="Recent submissions" action={next ? <Button href={`/dashboard/proof/${next.id}`} size="sm">Submit proof</Button> : null}>
              <ProofList runs={runs} limit={4} />
            </Panel>
            <Panel title="Medal shipments">
              {shipments[0] ? (
                <>
                  <p className="mb-5 font-semibold">{shipmentName(shipments[0])}</p>
                  <ShipmentSteps row={shipments[0]} />
                  <Button href="/dashboard/shipments" size="sm" variant="outline" className="mt-6">
                    See all shipments
                  </Button>
                </>
              ) : (
                <p className="text-[14px] text-ink-2">Your medal ships once your proof is approved.</p>
              )}
            </Panel>
          </div>
          <Panel title="My runs">
            <RunsTable runs={runs.slice(0, 5)} now={now} />
            <Link href="/dashboard/history" className="mt-4 inline-block text-[14px] font-semibold text-link underline">
              See full history, including e-bibs and receipts
            </Link>
          </Panel>
        </>
      ) : null}
    </div>
  );
}

function Stat({ icon, label, value, note, warm }: { icon: IconName; label: string; value: string; note: string; warm?: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-card p-4 sm:p-5", warm ? "border border-peach-light bg-peach-light" : "border border-line bg-white")}>
      <p className="flex items-center gap-2.5 text-[13px] leading-5 font-semibold sm:text-[14px]">
        <Icon name={icon} size={20} className="hidden shrink-0 sm:block" />
        {label}
      </p>
      <p className="mt-3 font-heading text-[28px] leading-9 font-bold tracking-[-1px] sm:text-[34px]">{value}</p>
      <p className="mt-1 text-[13px] leading-5 text-ink-2">{note}</p>
    </div>
  );
}

function ActiveRun({ run, now }: { run: Run; now: Date }) {
  const withUs = isWithUs(run);
  return (
    <Panel title="Active registration">
      <div className="flex items-center gap-5">
        <MedalTile event={run.event} region={run.region} />
        <div className="min-w-0">
          {run.event.isExclusive ? <Badge tone="limited">Exclusive</Badge> : null}
          <p className="mt-1 font-heading text-[22px] leading-7 font-bold">{run.event.title}</p>
          <p className="text-[14px] text-ink-2">
            {run.distanceKm} km {ACTIVITY_WORD[run.registration.activity]}. Bib {run.registration.bibNumber}.
          </p>
        </div>
      </div>
      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px] font-semibold">
        <span>Run window {formatDateRange(run.runWindowStart, run.runWindowEnd)}</span>
        {run.proofDeadline && !withUs ? (
          <span className="text-rust">{daysLeftText(run.proofDeadline, now) === "Today" ? "Last day to submit proof" : `${daysLeftText(run.proofDeadline, now)} left to submit proof`}</span>
        ) : null}
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-mist" role="progressbar" aria-label="Time passed in the run window" aria-valuemin={0} aria-valuemax={100} aria-valuenow={windowPercent(run, now)}>
        <div className="h-full rounded-full bg-pastel-deep" style={{ width: `${windowPercent(run, now)}%` }} />
      </div>
      <div className="mt-8">
        <StatusStepper current={currentStep(run, now)} />
      </div>
      <p className="mt-7 text-[15px] leading-6 text-ink-2">
        {withUs
          ? "We’re checking your proof, usually within two working days. We’ll email you the answer."
          : `Cover your ${run.distanceKm} km any day until ${formatDateOnly(run.runWindowEnd)}, in one go or across several days. Then share the activity link or a screenshot.`}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {runAction(run, now) === "submit" && !withUs ? (
          <Button href={`/dashboard/proof/${run.id}`} icon="upload">
            Submit proof
          </Button>
        ) : null}
        <Button href="/dashboard/postcards" variant="outline" icon="postcard">
          Read the postcards
        </Button>
      </div>
    </Panel>
  );
}

function NoActiveRun() {
  return (
    <Panel title="Active registration">
      <p className="text-ink-2">You have no run in progress.</p>
      <Button href="/events" className="mt-5">
        Find a run
      </Button>
    </Panel>
  );
}
