/** "My medal arrived damaged": within 48 hours of delivery, once, with a photo. */
import { and, eq, isNull, or } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";

export const DAMAGE_HOURS = 48;

export function canReportDamage(s: { status: string; deliveredAt: Date | null; damageReportedAt: Date | null }, now: Date): boolean {
  return s.status === "delivered" && s.deliveredAt !== null && s.damageReportedAt === null && now.getTime() - s.deliveredAt.getTime() <= DAMAGE_HOURS * 3_600_000;
}

/** Returns false when this runner can't report this parcel (not theirs, too late, or already reported). */
export async function reportDamage(db: Db, userId: string, shipmentId: string, note: string, photoPath: string, now: Date): Promise<boolean> {
  const [row] = await db
    .select({ shipment: schema.shipments })
    .from(schema.shipments)
    .leftJoin(schema.registrations, eq(schema.registrations.id, schema.shipments.registrationId))
    .leftJoin(schema.orders, eq(schema.orders.id, schema.shipments.orderId))
    .where(and(eq(schema.shipments.id, shipmentId), or(eq(schema.registrations.userId, userId), eq(schema.orders.userId, userId))));
  if (!row || !canReportDamage(row.shipment, now)) return false;
  const saved = await db
    .update(schema.shipments)
    .set({ damageReportedAt: now, damageNote: note, damagePhotoPath: photoPath })
    .where(and(eq(schema.shipments.id, shipmentId), isNull(schema.shipments.damageReportedAt)))
    .returning({ id: schema.shipments.id });
  return saved.length > 0;
}
