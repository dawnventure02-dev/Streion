import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { csvCell } from "@/lib/admin/rules";
import { logAction } from "@/lib/admin/service";
import { getCurrentUser } from "@/lib/auth";

/** The Notify me list as CSV. Exports of email addresses are recorded in the audit log. */
export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response(null, { status: 404 });
  const db = await getDb();
  const rows = await db
    .select({ email: schema.notifyRequests.email, title: schema.events.title, createdAt: schema.notifyRequests.createdAt, notifiedAt: schema.notifyRequests.notifiedAt })
    .from(schema.notifyRequests)
    .leftJoin(schema.events, eq(schema.events.id, schema.notifyRequests.eventId))
    .orderBy(asc(schema.notifyRequests.createdAt));
  await logAction(db, user.id, "notify_list_exported", "notify_requests");
  const lines = [["Email", "Waiting for", "Asked on", "Emailed on"], ...rows.map((r) => [r.email, r.title ?? "Next new region", r.createdAt.toISOString(), r.notifiedAt?.toISOString() ?? ""])];
  return new Response(`\uFEFF${lines.map((l) => l.map(csvCell).join(",")).join("\r\n")}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="notify-me.csv"', "Cache-Control": "private, no-store" },
  });
}
