import type { Metadata } from "next";
import { Suspense } from "react";
import { RunsTable } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadOrders, loadRuns } from "@/lib/dashboard/data";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "History", robots: { index: false } };

export default function HistoryPage() {
  return (
    <>
      <PageTitle title="History">Every registration and payment on your account.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <History />
      </Suspense>
    </>
  );
}

/** Amounts are on the receipts only: prices show in the Register section and at checkout, nowhere else. */
async function History() {
  const user = await requireUser("/dashboard/history");
  const db = await getDb();
  const [runs, orders] = await Promise.all([loadRuns(db, user.id), loadOrders(db, user.id)]);
  if (runs.length === 0 && orders.length === 0) {
    return (
      <Empty title="Nothing here yet" action={<Button href="/events">Find a run</Button>}>
        Your registrations and receipts will show here.
      </Empty>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {runs.length ? (
        <Panel title="Registrations">
          <RunsTable runs={runs} now={new Date()} />
        </Panel>
      ) : null}
      <Panel title="Payments">
        <ul className="flex flex-col divide-y divide-line">
          {orders.map(({ order, invoice, items }) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 text-[14px]">
              <span className="min-w-0 flex-1 basis-60">
                <span className="block text-[15px] font-semibold">{items.join(", ")}</span>
                <span className="text-ink-2">{formatDay(invoice?.issuedAt ?? order.createdAt)}</span>
              </span>
              {invoice ? (
                <a href={`/api/documents/receipt/${order.id}`} target="_blank" className="font-semibold text-link underline">
                  Receipt {invoice.invoiceNumber}
                </a>
              ) : (
                <span className="text-ink-2">Covered by your pass</span>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
