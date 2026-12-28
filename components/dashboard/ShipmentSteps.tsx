import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import type { ShipmentRow } from "@/lib/dashboard/data";
import { formatDay } from "@/lib/format";

const ORDER = ["pending", "packed", "shipped", "out_for_delivery", "delivered"];

/** Proof verified, Packed, Shipped, Out for delivery, Delivered, each with its date. */
export function ShipmentSteps({ row }: { row: ShipmentRow }) {
  const { shipment, registration } = row;
  const reached = shipment.status === "damaged" ? 4 : ORDER.indexOf(shipment.status);
  const steps: { label: string; date: Date | null }[] = [
    { label: registration ? "Proof verified" : "Order confirmed", date: registration?.verifiedAt ?? shipment.createdAt },
    { label: "Packed", date: shipment.packedAt },
    { label: "Shipped", date: shipment.shippedAt },
    { label: "Out for delivery", date: null },
    { label: "Delivered", date: shipment.deliveredAt },
  ];
  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => {
        const done = i <= reached;
        return (
          <li key={step.label} className="relative flex items-start gap-3.5 pb-7 last:pb-0">
            {i < steps.length - 1 ? <span aria-hidden className={cn("absolute top-6 bottom-0 left-3 w-0.5 -translate-x-1/2", i < reached ? "bg-ink" : "bg-line")} /> : null}
            <span className={cn("relative grid size-6 shrink-0 place-items-center rounded-full border-2", done ? "border-ink bg-ink text-white" : "border-line bg-white")}>
              {done ? <Icon name="check" size={13} strokeWidth={2.6} /> : null}
            </span>
            <span className={cn("flex-1 text-[15px] leading-6", done ? "font-semibold" : "text-ink-2")}>
              {step.label}
              {done ? <span className="sr-only">, done</span> : null}
            </span>
            {done && step.date ? <span className="text-[13px] leading-6 text-ink-2">{formatDay(step.date)}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

export const shipmentName = (row: ShipmentRow) => (row.event ? `${row.region?.name ?? row.event.title} medal` : "Sunrise to Starlight board");
