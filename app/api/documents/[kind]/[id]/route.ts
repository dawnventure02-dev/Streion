import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { FINISHED } from "@/lib/dashboard/rules";
import { formatDateOnly, formatDateRange, formatDay } from "@/lib/format";
import { loadOrder } from "@/lib/orders/orders";
import { bibPdf, certificatePdf, receiptPdf, type RunDocument } from "@/lib/pdf/documents";
import { businessDetails } from "@/lib/pdf/gst";

const notFound = () => new Response(null, { status: 404 });
const WORDS: Record<string, string> = { run: "run", walk: "walk", cycle: "ride" };

/** /api/documents/certificate|bib/<registration id> and /receipt/<order id>: the owner's own, or any for an admin. */
export async function GET(_request: Request, { params }: RouteContext<"/api/documents/[kind]/[id]">) {
  const { kind, id } = await params;
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  const db = await getDb();
  const mayOpen = (ownerId: string | null) => ownerId === user.id || user.role === "admin";

  if (kind === "receipt") {
    const found = await loadOrder(db, id);
    if (!found?.invoice || !mayOpen(found.order.userId)) return notFound();
    const [payment] = await db
      .select({ id: schema.payments.razorpayPaymentId })
      .from(schema.payments)
      .where(and(eq(schema.payments.orderId, id), eq(schema.payments.status, "captured")));
    const receipt = {
      number: found.invoice.invoiceNumber,
      issuedOn: formatDay(found.invoice.issuedAt),
      buyer: found.invoice.buyer,
      paymentId: payment?.id ?? null,
      items: found.items.map((i) => ({ name: i.name, quantity: i.quantity, unitPricePaise: i.unitPricePaise, gstRate: Number(i.gstRate) })),
      totalPaise: found.order.totalPaise,
    };
    return pdf(await receiptPdf(receipt, businessDetails()), `receipt-${receipt.number.replace(/\//g, "-")}`);
  }

  const [row] = await db
    .select({ r: schema.registrations, event: schema.events, region: schema.regions, name: schema.profiles.fullName })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.registrations.userId))
    .leftJoin(schema.regions, eq(schema.regions.id, schema.events.regionId))
    .where(eq(schema.registrations.id, id));
  if (!row || !mayOpen(row.r.userId) || !row.r.bibNumber) return notFound();
  const run: RunDocument = {
    name: row.name,
    title: row.event.title,
    region: row.region,
    distanceKm: row.r.distanceKm,
    activity: WORDS[row.r.activity],
    bibNumber: row.r.bibNumber,
  };
  if (kind === "bib") {
    return pdf(await bibPdf({ ...run, name: row.r.bibName || row.name, runWindow: formatDateRange(row.event.runWindowStart, row.event.runWindowEnd) }), `bib-${run.bibNumber}`);
  }
  if (kind === "certificate" && FINISHED.includes(row.r.status)) {
    const [last] = await db
      .select({ day: schema.proofs.activityDate })
      .from(schema.proofs)
      .where(and(eq(schema.proofs.registrationId, id), eq(schema.proofs.status, "approved")))
      .orderBy(desc(schema.proofs.activityDate))
      .limit(1);
    return pdf(await certificatePdf({ ...run, finishedOn: last ? formatDateOnly(last.day) : formatDay(row.r.verifiedAt!) }), `certificate-${row.event.slug}`);
  }
  return notFound();
}

function pdf(data: Buffer, name: string) {
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="streion-${name}.pdf"`, "Cache-Control": "private, no-store" },
  });
}
