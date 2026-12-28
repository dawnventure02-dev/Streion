import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { Suspense } from "react";
import { EventForm } from "@/components/admin/EventForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "New event" };

export default function NewEventPage() {
  return (
    <>
      <PageTitle title="New event">Create it unpublished, add its price, postcards and questions, then publish it.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await requireRole(["admin"], "/admin/events/new");
  const db = await getDb();
  const regions = await db.select({ id: schema.regions.id, name: schema.regions.name }).from(schema.regions).orderBy(asc(schema.regions.number));
  return (
    <Panel>
      <EventForm event={null} regions={regions} />
    </Panel>
  );
}
