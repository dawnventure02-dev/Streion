import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { Suspense } from "react";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage() {
  return (
    <>
      <PageTitle title="Audit log">The latest 200 changes. Entries can’t be edited here.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Log />
      </Suspense>
    </>
  );
}

const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

async function Log() {
  await requireRole(["admin"], "/admin/audit");
  const db = await getDb();
  const rows = await db
    .select({ log: schema.auditLog, name: schema.profiles.fullName })
    .from(schema.auditLog)
    .leftJoin(schema.profiles, eq(schema.profiles.userId, schema.auditLog.actorId))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(200);
  return (
    <Panel>
      {rows.length === 0 ? <p className="text-ink-2">Nothing yet.</p> : null}
      <ul className="flex flex-col divide-y divide-line text-[14px]">
        {rows.map(({ log, name }) => (
          <li key={log.id} className="py-3">
            <span className="font-semibold">{log.action.replace(/_/g, " ")}</span> <span className="text-ink-2">by {name ?? "the site"}, {time.format(log.createdAt)}</span>
            {log.details ? <code className="mt-1 block text-[12px] break-all text-ink-2">{JSON.stringify(log.details)}</code> : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
