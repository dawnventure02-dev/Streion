import { saveEvent } from "@/app/(admin)/actions";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field, SelectField } from "@/components/ui/Field";
import type { schema } from "@/db";
import { istDate } from "@/lib/event-status";
import { AdminForm } from "./AdminForm";
import { TextArea } from "@/components/ui/TextArea";

type Event = typeof schema.events.$inferSelect;
type Region = Pick<typeof schema.regions.$inferSelect, "id" | "name">;

export function EventForm({ event, regions }: { event: Event | null; regions: readonly Region[] }) {
  return (
    <AdminForm action={saveEvent.bind(null, event?.id ?? null)} submit={event ? "Save event" : "Create event"} className="gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={event?.title} />
        <Field label="Web address" name="slug" defaultValue={event?.slug} hint="streion.com/events/…" />
        <SelectField
          label="Type"
          name="type"
          defaultValue={event?.type ?? "festival"}
          options={[
            { value: "region", label: "Region" },
            { value: "festival", label: "Festival" },
            { value: "exclusive", label: "Exclusive" },
          ]}
        />
        <SelectField label="Region" name="regionId" defaultValue={event?.regionId ?? ""} options={[{ value: "", label: "None" }, ...regions.map((r) => ({ value: r.id, label: r.name }))]} />
      </div>
      <TextArea label="Story" name="story" defaultValue={event?.story} rows={5} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Distances in km" name="distances" defaultValue={event?.distancesKm.join(", ")} placeholder="5, 10, 21" />
        <fieldset>
          <legend className="mb-3 text-[14px] leading-5 font-semibold">Activities</legend>
          <div className="flex gap-6">
            {(["run", "walk", "cycle"] as const).map((a) => (
              <Checkbox key={a} name={`activity-${a}`} defaultChecked={event ? event.activities.includes(a) : a !== "cycle"}>
                {a[0].toUpperCase() + a.slice(1)}
              </Checkbox>
            ))}
          </div>
        </fieldset>
        <Field label="Registration opens" name="opens" type="date" defaultValue={event ? istDate(event.opensAt) : ""} />
        <Field label="Registration closes" name="closes" type="date" defaultValue={event ? istDate(event.registrationClosesAt) : ""} hint="The last day, until 11:59 pm IST." />
        <Field label="Run window starts" name="runFrom" type="date" defaultValue={event?.runWindowStart} />
        <Field label="Run window ends" name="runTo" type="date" defaultValue={event?.runWindowEnd} />
        <Field label="Days to send proof" name="proofDays" inputMode="numeric" defaultValue={String(event?.proofDays ?? 30)} hint="Never later than 7 days after the run window." />
        <Field label="After it ends (optional)" name="returnsLabel" defaultValue={event?.returnsLabel ?? ""} placeholder="Returns October 2028" />
      </div>
      <div className="flex flex-col gap-3">
        <Checkbox name="isPublished" defaultChecked={event?.isPublished}>
          Published: anyone can see it
        </Checkbox>
        <Checkbox name="isExclusive" defaultChecked={event?.isExclusive}>
          Exclusive: it will not return
        </Checkbox>
        <Checkbox name="isCatchUp" defaultChecked={event?.isCatchUp}>
          Catch-up edition of a region
        </Checkbox>
      </div>
      {event ? <p className="text-[14px] text-ink-2">People who have registered keep their proof deadline when you change these dates.</p> : null}
    </AdminForm>
  );
}
