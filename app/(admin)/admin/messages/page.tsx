import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <>
      <PageTitle title="Messages">From the Contact and Teams pages. Reply from your own email.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Messages />
      </Suspense>
    </>
  );
}

async function Messages() {
  await requireRole(["admin"], "/admin/messages");
  const db = await getDb();
  const [contact, teams] = await Promise.all([
    db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(100),
    db.select().from(schema.teamEnquiries).orderBy(desc(schema.teamEnquiries.createdAt)).limit(100),
  ]);
  const lists = [
    { title: "Contact", rows: contact.map((m) => ({ id: m.id, who: m.name, email: m.email, at: m.createdAt, text: m.message })) },
    {
      title: "Teams",
      rows: teams.map((t) => ({ id: t.id, who: `${t.contactName}, ${t.organisation}`, email: t.email, at: t.createdAt, text: [t.groupSize ? `${t.groupSize} people.` : "", t.phone ?? "", t.message ?? ""].filter(Boolean).join(" ") })),
    },
  ];
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      {lists.map((list) => (
        <Panel key={list.title} title={list.title}>
          {list.rows.length === 0 ? <p className="text-ink-2">Nothing yet.</p> : null}
          <ul className="flex flex-col divide-y divide-line">
            {list.rows.map((m) => (
              <li key={m.id} className="py-4 text-[15px]">
                <p className="font-semibold">{m.who}</p>
                <p className="text-[14px] text-ink-2">
                  <a href={`mailto:${encodeURIComponent(m.email)}`} className="break-all text-link underline">
                    {m.email}
                  </a>
                  , {formatDay(m.at)}
                </p>
                <p className="mt-2 break-words whitespace-pre-line">{m.text}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
