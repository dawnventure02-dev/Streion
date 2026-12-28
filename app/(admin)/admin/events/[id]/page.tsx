import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { deleteExtra, saveExtra } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { EventForm } from "@/components/admin/EventForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { EventCard } from "@/components/events/EventCard";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { toPublicEvent } from "@/lib/events";
import { TextArea } from "@/components/ui/TextArea";

export const metadata: Metadata = { title: "Edit event" };
type Props = PageProps<"/admin/events/[id]">;

export default function EditEventPage({ params }: Props) {
  return (
    <>
      <PageTitle title="Edit event" />
      <Suspense fallback={<PageLoading />}>
        <Edit params={params} />
      </Suspense>
    </>
  );
}

async function Edit({ params }: Pick<Props, "params">) {
  const { id } = await params;
  await requireRole(["admin"], `/admin/events/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const [event] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!event) notFound();
  const [regions, postcards, questions] = await Promise.all([
    db.select().from(schema.regions).orderBy(asc(schema.regions.number)),
    db.select().from(schema.postcards).where(eq(schema.postcards.eventId, id)).orderBy(asc(schema.postcards.position)),
    db.select().from(schema.eventFaq).where(eq(schema.eventFaq.eventId, id)).orderBy(asc(schema.eventFaq.position)),
  ]);
  const region = regions.find((r) => r.id === event.regionId) ?? null;
  const preview = toPublicEvent({ ...event, region }, postcards.length, new Date());
  const nextPosition = (rows: { position: number }[]) => String(Math.max(0, ...rows.map((r) => r.position)) + 1);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_290px]">
        <Panel>
          <EventForm key={event.updatedAt.getTime()} event={event} regions={regions} />
        </Panel>
        <div className="flex flex-col gap-4">
          <h2 className="text-h4">Preview</h2>
          <EventCard event={preview} />
          {event.isPublished ? (
            <Button href={`/events/${event.slug}`} variant="outline" size="sm">
              Open its page
            </Button>
          ) : null}
        </div>
      </div>
      <Panel title="Postcards" note="Runners read these after they register.">
        <Extras>
          {postcards.map((p) => (
            <Extra key={p.id} title={`${p.position}. ${p.place}`} remove={deleteExtra.bind(null, id, "postcard", p.id)}>
              <PostcardForm eventId={id} row={p} position={String(p.position)} />
            </Extra>
          ))}
          <Extra key={`new-${postcards.length}`} title="Add a postcard">
            <PostcardForm eventId={id} position={nextPosition(postcards)} />
          </Extra>
        </Extras>
      </Panel>
      <Panel title="Questions" note="Shown under “About this run”.">
        <Extras>
          {questions.map((q) => (
            <Extra key={q.id} title={`${q.position}. ${q.question}`} remove={deleteExtra.bind(null, id, "question", q.id)}>
              <QuestionForm eventId={id} row={q} position={String(q.position)} />
            </Extra>
          ))}
          <Extra key={`new-${questions.length}`} title="Add a question">
            <QuestionForm eventId={id} position={nextPosition(questions)} />
          </Extra>
        </Extras>
      </Panel>
    </div>
  );
}

const Extras = ({ children }: { children: ReactNode }) => <div className="flex flex-col divide-y divide-line">{children}</div>;

function Extra({ title, remove, children }: { title: string; remove?: () => ReturnType<typeof deleteExtra>; children: ReactNode }) {
  return (
    <details className="py-3">
      <summary className="cursor-pointer text-[15px] font-semibold">{title}</summary>
      <div className="flex flex-col gap-4 pt-4 pb-2">
        {children}
        {remove ? <AdminForm action={remove} submit="Delete" variant="outline" confirm="Delete this? It can’t be undone." /> : null}
      </div>
    </details>
  );
}

function PostcardForm({ eventId, row, position }: { eventId: string; row?: typeof schema.postcards.$inferSelect; position: string }) {
  return (
    <AdminForm action={saveExtra.bind(null, eventId, row?.id ?? null)} submit="Save postcard" variant="secondary">
      <input type="hidden" name="kind" value="postcard" />
      <div className="grid gap-4 sm:grid-cols-[100px_1fr_1fr]">
        <Field label="Number" name="position" inputMode="numeric" defaultValue={position} />
        <Field label="Place" name="place" defaultValue={row?.place} />
        <Field label="State" name="state" defaultValue={row?.state} />
      </div>
      <TextArea label="Story" name="story" defaultValue={row?.story} />
    </AdminForm>
  );
}

function QuestionForm({ eventId, row, position }: { eventId: string; row?: typeof schema.eventFaq.$inferSelect; position: string }) {
  return (
    <AdminForm action={saveExtra.bind(null, eventId, row?.id ?? null)} submit="Save question" variant="secondary">
      <input type="hidden" name="kind" value="question" />
      <div className="grid gap-4 sm:grid-cols-[100px_1fr]">
        <Field label="Number" name="position" inputMode="numeric" defaultValue={position} />
        <Field label="Question" name="question" defaultValue={row?.question} />
      </div>
      <TextArea label="Answer" name="answer" defaultValue={row?.answer} rows={3} />
    </AdminForm>
  );
}
