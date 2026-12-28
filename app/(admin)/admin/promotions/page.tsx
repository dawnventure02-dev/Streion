import type { Metadata } from "next";
import { count, desc, eq, isNull } from "drizzle-orm";
import { Suspense } from "react";
import { deleteAnnouncement, saveAnnouncement, setFeatured } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { Field, SelectField } from "@/components/ui/Field";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { eventStatus } from "@/lib/event-status";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Promotions" };

export default function PromotionsPage() {
  return (
    <>
      <PageTitle title="Promotions" />
      <Suspense fallback={<PageLoading />}>
        <Promotions />
      </Suspense>
    </>
  );
}

async function Promotions() {
  await requireRole(["admin"], "/admin/promotions");
  const db = await getDb();
  const now = new Date();
  const [announcements, events, waiting] = await Promise.all([
    db.select().from(schema.announcements).orderBy(desc(schema.announcements.startsAt)).limit(20),
    db.select().from(schema.events).where(eq(schema.events.isPublished, true)),
    db
      .select({ title: schema.events.title, kind: schema.notifyRequests.kind, n: count() })
      .from(schema.notifyRequests)
      .leftJoin(schema.events, eq(schema.events.id, schema.notifyRequests.eventId))
      .where(isNull(schema.notifyRequests.notifiedAt))
      .groupBy(schema.events.title, schema.notifyRequests.kind),
  ]);
  const current = events.filter((e) => ["open", "upcoming"].includes(eventStatus(e, now)));
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Panel title="Announcement bar" note="Shown at the top of every public page. If two overlap, the one ending first shows.">
        <AdminForm action={saveAnnouncement} submit="Add announcement">
          <Field label="Text" name="text" maxLength={140} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Link words (optional)" name="linkLabel" />
            <Field label="Link address (optional)" name="linkHref" placeholder="/events" />
            <Field label="First day" name="from" type="date" />
            <Field label="Last day" name="to" type="date" />
          </div>
        </AdminForm>
        <ul className="mt-6 flex flex-col divide-y divide-line">
          {announcements.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 py-4 text-[14px]">
              <span>
                <span className="block font-semibold">{a.text}</span>
                <span className="text-ink-2">
                  {formatDay(a.startsAt)} to {formatDay(a.endsAt)}
                  {a.startsAt <= now && a.endsAt > now ? ", showing now" : ""}
                </span>
              </span>
              <AdminForm action={deleteAnnouncement.bind(null, a.id)} submit="Delete" variant="outline" confirm="Delete this announcement?" />
            </li>
          ))}
        </ul>
      </Panel>
      <div className="flex flex-col gap-6">
        <Panel title="Featured on Home" note="The event with the countdown.">
          <AdminForm action={setFeatured} submit="Save">
            <SelectField
              label="Event"
              name="eventId"
              defaultValue={current.find((e) => e.isFeatured)?.id ?? ""}
              options={[{ value: "", label: "Let the site choose" }, ...current.map((e) => ({ value: e.id, label: e.title }))]}
            />
          </AdminForm>
        </Panel>
        <Panel title="Notify me" note="People waiting for an email. The daily job sends it when the run opens.">
          <ul className="mb-5 flex flex-col gap-2 text-[15px]">
            {waiting.length === 0 ? <li className="text-ink-2">Nobody is waiting.</li> : null}
            {waiting.map((w) => (
              <li key={`${w.title}-${w.kind}`} className="flex justify-between gap-4">
                <span>{w.title ?? "Next new region"}</span>
                <span className="font-semibold">{w.n}</span>
              </li>
            ))}
          </ul>
          <a href="/api/admin/notify" download className={buttonClasses("outline", "sm")}>
            Export the list
          </a>
        </Panel>
      </div>
    </div>
  );
}
