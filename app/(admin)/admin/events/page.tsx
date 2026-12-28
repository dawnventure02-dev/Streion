import type { Metadata } from "next";
import { count, desc, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { eventStatus } from "@/lib/event-status";
import { formatDateRange } from "@/lib/format";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage() {
  return (
    <>
      <PageTitle title="Events" actions={<Button href="/admin/events/new" icon="plus">New event</Button>} />
      <Suspense fallback={<PageLoading />}>
        <List />
      </Suspense>
    </>
  );
}

const STATUS = {
  upcoming: { tone: "soon", label: "Upcoming" },
  open: { tone: "open", label: "Open" },
  closed: { tone: "review", label: "Registration closed" },
  past: { tone: "sample", label: "Past" },
} as const;

async function List() {
  await requireRole(["admin"], "/admin/events");
  const db = await getDb();
  const [events, counts] = await Promise.all([
    db.select().from(schema.events).orderBy(desc(schema.events.opensAt)),
    db.select({ eventId: schema.registrations.eventId, n: count() }).from(schema.registrations).where(ne(schema.registrations.status, "pending_payment")).groupBy(schema.registrations.eventId),
  ]);
  const registered = new Map(counts.map((c) => [c.eventId, c.n]));
  const priced = new Set((await db.select({ eventId: schema.products.eventId }).from(schema.products).where(eq(schema.products.kind, "entry"))).map((p) => p.eventId));
  return (
    <Panel>
      <ul className="flex flex-col divide-y divide-line">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/events/${e.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 py-4 text-[14px] hover:bg-mist">
              <span className="min-w-0 flex-1 basis-64">
                <span className="block text-[15px] font-semibold">{e.title}</span>
                <span className="text-ink-2">Run {formatDateRange(e.runWindowStart, e.runWindowEnd)}</span>
              </span>
              <span className="text-ink-2">{registered.get(e.id) ?? 0} registered</span>
              <span className="flex gap-2">
                {priced.has(e.id) ? null : <Badge tone="attention">No price</Badge>}
                <Badge tone={e.isPublished ? STATUS[eventStatus(e)].tone : "sample"}>{e.isPublished ? STATUS[eventStatus(e)].label : "Not published"}</Badge>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
