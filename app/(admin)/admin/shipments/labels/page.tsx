import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading, PageTitle } from "@/components/dashboard/Shell";
import { getDb } from "@/db";
import { addressLines, SHIPMENT_TABS, shipmentsWith } from "@/lib/admin/shipments";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Address labels" };

/** Two labels across an A4 sheet. The print styles hide the rest of the panel. */
export default function LabelsPage({ searchParams }: PageProps<"/admin/shipments/labels">) {
  return (
    <>
      <style>{`@media print { body * { visibility: hidden } #labels, #labels * { visibility: visible } #labels { position: absolute; inset: 0; } }`}</style>
      <PageTitle title="Address labels">Press Ctrl + P to print them.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Labels searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Labels({ searchParams }: Pick<PageProps<"/admin/shipments/labels">, "searchParams">) {
  await requireRole(["admin"], "/admin/shipments/labels");
  const { tab } = await searchParams;
  const current = SHIPMENT_TABS.find((t) => t.key === tab) ?? SHIPMENT_TABS[0];
  const rows = await shipmentsWith(await getDb(), current.statuses);
  return (
    <ul id="labels" className="grid grid-cols-2 gap-3 bg-white p-3">
      {rows.map((r) => (
        <li key={r.shipment.id} className="break-inside-avoid rounded-input border border-ink p-4 text-[15px] leading-6">
          <span className="block text-[12px] text-ink-2">To</span>
          {addressLines(r.address).map((line, i) => (
            <span key={line} className={i === 0 ? "block font-bold" : "block"}>
              {line}
            </span>
          ))}
          <span className="mt-2 block text-[12px] text-ink-2">{r.item}</span>
        </li>
      ))}
    </ul>
  );
}
