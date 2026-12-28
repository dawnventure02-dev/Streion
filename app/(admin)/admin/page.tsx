import { and, count, eq, gte, inArray, ne, sum } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { istDate } from "@/lib/event-status";
import { formatDay, formatRupees } from "@/lib/format";

export default function AdminPage() {
  return (
    <>
      <PageTitle title="Admin" />
      <Suspense fallback={<PageLoading />}>
        <Overview />
      </Suspense>
    </>
  );
}

/** Things only a person can sort out, written by the payment code. */
const FLAGS: Record<string, string> = {
  payment_amount_mismatch: "A payment didn’t match its order. Check it in Razorpay.",
  payment_captured_twice: "Someone paid twice for one order. Return the second payment in Razorpay.",
  pass_used_twice: "A pass was used twice for one run. The second registration is on hold.",
};

async function Overview() {
  const user = await requireRole(["admin", "reviewer"]);
  if (user.role === "reviewer") redirect("/admin/proofs");
  const db = await getDb();
  const now = new Date();
  const today = istDate(now);
  const startOfDay = new Date(`${today}T00:00:00+05:30`);
  const startOfMonth = new Date(`${today.slice(0, 7)}-01T00:00:00+05:30`);
  const [[registrations], [proofs], [toPack], [revenue], flags] = await Promise.all([
    db.select({ n: count() }).from(schema.registrations).where(and(gte(schema.registrations.createdAt, startOfDay), ne(schema.registrations.status, "pending_payment"))),
    db.select({ n: count() }).from(schema.proofs).where(eq(schema.proofs.status, "in_review")),
    db.select({ n: count() }).from(schema.shipments).where(eq(schema.shipments.status, "pending")),
    db.select({ paise: sum(schema.orders.totalPaise) }).from(schema.invoices).innerJoin(schema.orders, eq(schema.orders.id, schema.invoices.orderId)).where(gte(schema.invoices.issuedAt, startOfMonth)),
    db.select().from(schema.auditLog).where(inArray(schema.auditLog.action, Object.keys(FLAGS))).limit(20),
  ]);
  const stats = [
    { label: "Registrations today", value: registrations.n, href: "/admin/registrations" },
    { label: "Proofs waiting", value: proofs.n, href: "/admin/proofs" },
    { label: "Shipments to pack", value: toPack.n, href: "/admin/shipments" },
    { label: "Revenue this month", value: formatRupees(Number(revenue.paise ?? 0)), href: "/admin/registrations" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="block rounded-card border border-line bg-white p-5 hover:border-pastel-deep">
              <span className="text-[14px] font-semibold text-ink-2">{s.label}</span>
              <span className="mt-2 block font-heading text-[30px] leading-9 font-bold">{s.value}</span>
            </Link>
          </li>
        ))}
      </ul>
      {flags.length ? (
        <Panel title="Needs a person">
          <ul className="flex flex-col divide-y divide-line text-[15px]">
            {flags.map((f) => (
              <li key={f.id} className="py-3">
                <span className="font-semibold">{FLAGS[f.action]}</span>
                <span className="block text-[13px] break-all text-ink-2">
                  {formatDay(f.createdAt)}, {f.entity} {f.entityId}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
