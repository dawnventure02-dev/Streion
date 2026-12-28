import type { Metadata } from "next";
import { Suspense } from "react";
import { MedalTile } from "@/components/dashboard/RunParts";
import { DamageForm } from "@/components/dashboard/DamageForm";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { ShipmentSteps, shipmentName } from "@/components/dashboard/ShipmentSteps";
import { buttonClasses } from "@/components/ui/Button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { canReportDamage } from "@/lib/damage";
import { loadShipments } from "@/lib/dashboard/data";
import { formatDay } from "@/lib/format";
import { uploadsEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "Medal shipments", robots: { index: false } };

export default function ShipmentsPage() {
  return (
    <>
      <PageTitle title="Medal shipments">Each medal ships after its proof is approved. Shipping in India is free.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Shipments />
      </Suspense>
    </>
  );
}

async function Shipments() {
  const user = await requireUser("/dashboard/shipments");
  const rows = await loadShipments(await getDb(), user.id);
  const now = new Date();
  if (rows.length === 0) return <Empty title="Nothing on its way yet">Finish a run and send your proof. Once we approve it, you can follow your medal here.</Empty>;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {rows.map((row) => (
        <Panel key={row.shipment.id}>
          <div className="mb-7 flex items-center gap-4">
            {row.event ? <MedalTile event={row.event} region={row.region} size={72} /> : null}
            <div className="min-w-0">
              <h2 className="text-h4">{shipmentName(row)}</h2>
              <p className="text-[14px] text-ink-2">{row.shipment.awbNumber ? `${row.shipment.courier}, tracking ${row.shipment.awbNumber}` : row.shipment.replacesId ? "Replacement" : "We’ll add tracking when it ships"}</p>
            </div>
          </div>
          <ShipmentSteps row={row} />
          {row.shipment.trackingUrl ? (
            <a href={row.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("outline", "sm", "mt-6")}>
              Track on courier site
            </a>
          ) : null}
          {row.shipment.damageReportedAt ? (
            <p className="mt-6 rounded-input bg-peach-light px-4 py-3 text-[14px] leading-5 text-rust">
              You reported damage on {formatDay(row.shipment.damageReportedAt)}. {row.shipment.status === "damaged" ? "We’re sending a replacement." : "We’re looking at your photo."}
            </p>
          ) : canReportDamage(row.shipment, now) && uploadsEnabled() ? (
            <DamageForm shipmentId={row.shipment.id} />
          ) : null}
        </Panel>
      ))}
    </div>
  );
}
