import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { CurrentUser } from "@/lib/auth";

/** The runner's saved details, to fill in the checkout form. */
export async function checkoutDefaults(user: CurrentUser) {
  const db = await getDb();
  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id));
  const [address] = await db
    .select()
    .from(schema.addresses)
    .where(and(eq(schema.addresses.userId, user.id), eq(schema.addresses.isDefault, true)));
  return {
    needsAdult: !profile?.adultConfirmedAt,
    values: {
      fullName: profile?.fullName ?? "",
      email: user.email,
      bibName: profile?.bibName ?? (profile?.fullName.split(/\s+/)[0] ?? "").toUpperCase().slice(0, 20),
      phone: address?.phone ?? profile?.phone ?? "",
      line1: address?.line1 ?? "",
      landmark: address?.landmark ?? "",
      pincode: address?.pincode ?? "",
      city: address?.city ?? "",
      state: address?.state ?? "",
    },
  };
}
