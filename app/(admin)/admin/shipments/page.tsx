import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { moveShipment, replaceShipment } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { getDb } from "@/db";
import { addressLines, SHIPMENT_TABS, shipmentsWith } from "@/lib/admin/shipments";
import { requireRole } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatDay } from "@/lib/format";
import { privateLink } from "@/lib/storage";

export const metadata: Metadata = { title: "Shipments" };

export default function ShipmentsPage({ searchParams }: PageProps<"/admin/shipments">) {
  return (
    <>
      <PageTitle title="Shipments" />
      <Suspense fallback={<PageLoading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/shipments">, "searchParams">) {
  await requireRole(["admin"], "/admin/shipments");
  const { tab } = await searchParams;
  const current = SHIPMENT_TABS.find((t) => t.key === tab) ?? SHIPMENT_TABS[0];
  const rows = await shipmentsWith(await getDb(), current.statuses);
  const photos = new Map(await Promise.all(rows.filter((r) => r.shipment.damagePhotoPath).map(async (r) => [r.shipment.id, await privateLink(r.shipment.damagePhotoPath!)] as const)));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Shipment stage" className="flex flex-wrap gap-2.5">
          {SHIPMENT_TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/shipments?tab=${t.key}`}
              aria-current={t === current ? "page" : undefined}
              className={cn("inline-flex h-[38px] items-center rounded-full px-4 text-[14px]", t === current ? "bg-pastel font-semibold" : "border border-line bg-white font-medium text-ink-2 hover:text-ink")}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        {rows.length && (current.key === "pack" || current.key === "ship") ? (
          <Button href={`/admin/shipments/labels?tab=${current.key}`} size="sm" variant="outline" prefetch={false}>
            Print address labels
          </Button>
        ) : null}
      </div>
      {rows.length === 0 ? <p className="text-ink-2">Nothing here.</p> : null}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {rows.map(({ shipment: s, registration, item, address }) => (
          <Panel key={s.id}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-[17px] leading-6">{item}</h2>
              {s.status === "damaged" ? <Badge tone="attention">Replaced</Badge> : s.replacesId ? <Badge tone="limited">Replacement</Badge> : null}
            </div>
            <address className="text-[14px] leading-6 not-italic">
              {addressLines(address).map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-2 text-[14px] text-ink-2">{[registration?.tshirtSize ? `T-shirt ${registration.tshirtSize}` : null, s.awbNumber ? `${s.courier}, ${s.awbNumber}` : null].filter(Boolean).join(". ")}</p>
            {s.damageReportedAt ? (
              <div className="mt-4 rounded-input bg-peach-light p-4 text-[14px] text-rust">
                <p className="font-semibold">Reported damaged on {formatDay(s.damageReportedAt)}</p>
                <p>{s.damageNote}</p>
                {photos.get(s.id) ? (
                  <a href={photos.get(s.id)!} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    See the photo
                  </a>
                ) : null}
              </div>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-3">
              {s.status === "pending" ? <AdminForm action={moveShipment.bind(null, s.id, "packed")} submit="Mark as packed" /> : null}
              {s.status === "packed" ? (
                <AdminForm action={moveShipment.bind(null, s.id, "shipped")} submit="Mark as shipped" className="w-full">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Courier" name="courier" />
                    <Field label="Tracking number" name="awbNumber" />
                    <Field label="Tracking link (optional)" name="trackingUrl" type="url" placeholder="https://" className="sm:col-span-2" />
                  </div>
                </AdminForm>
              ) : null}
              {s.status === "shipped" ? <AdminForm action={moveShipment.bind(null, s.id, "out_for_delivery")} submit="Out for delivery" variant="outline" /> : null}
              {s.status === "shipped" || s.status === "out_for_delivery" ? <AdminForm action={moveShipment.bind(null, s.id, "delivered")} submit="Delivered" /> : null}
              {s.status === "delivered" ? (
                <AdminForm action={replaceShipment.bind(null, s.id)} submit="Send a replacement" variant="outline" confirm="Mark this parcel as damaged and send another?" />
              ) : null}
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
