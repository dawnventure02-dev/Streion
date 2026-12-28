import { asc, eq, inArray } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import type { AddressInput } from "@/lib/checkout-rules";

export const SHIPMENT_TABS = [
  { key: "pack", label: "To pack", statuses: ["pending"] },
  { key: "ship", label: "To ship", statuses: ["packed"] },
  { key: "transit", label: "In transit", statuses: ["shipped", "out_for_delivery"] },
  { key: "delivered", label: "Delivered", statuses: ["delivered", "damaged"] },
] as const;

export async function shipmentsWith(db: Db, statuses: readonly ("pending" | "packed" | "shipped" | "out_for_delivery" | "delivered" | "damaged")[]) {
  const rows = await db
    .select({ shipment: schema.shipments, registration: schema.registrations, title: schema.events.title })
    .from(schema.shipments)
    .leftJoin(schema.registrations, eq(schema.registrations.id, schema.shipments.registrationId))
    .leftJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .where(inArray(schema.shipments.status, [...statuses]))
    .orderBy(asc(schema.shipments.createdAt))
    .limit(200);
  return rows.map((r) => ({ ...r, address: r.shipment.address as Partial<AddressInput>, item: r.title ? `${r.title} medal` : "Sunrise to Starlight board" }));
}

export const addressLines = (a: Partial<AddressInput>) => [a.recipientName, a.line1, a.landmark, [a.city, a.state].filter(Boolean).join(", "), a.pincode, a.phone].filter((l): l is string => Boolean(l));
