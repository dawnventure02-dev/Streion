import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { extendDeadline } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { ProofBadge } from "@/components/dashboard/RunParts";
import { PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { Field } from "@/components/ui/Field";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatDateOnly, formatDay, formatRupees } from "@/lib/format";
import { privateLink } from "@/lib/storage";

export const metadata: Metadata = { title: "Registration" };
type Props = PageProps<"/admin/registrations/[id]">;

export default function RegistrationPage({ params }: Props) {
  return (
    <>
      <PageTitle title="Registration" />
      <Suspense fallback={<PageLoading />}>
        <Details params={params} />
      </Suspense>
    </>
  );
}

async function Details({ params }: Pick<Props, "params">) {
  const { id } = await params;
  await requireRole(["admin"], `/admin/registrations/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const [row] = await db
    .select({ r: schema.registrations, event: schema.events, profile: schema.profiles, email: authUsers.email })
    .from(schema.registrations)
    .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
    .leftJoin(schema.profiles, eq(schema.profiles.userId, schema.registrations.userId))
    .leftJoin(authUsers, eq(authUsers.id, schema.registrations.userId))
    .where(eq(schema.registrations.id, id));
  if (!row) notFound();
  const { r, event, profile, email } = row;
  const [payments, proofs, shipments, log] = await Promise.all([
    db
      .select({ order: schema.orders, payment: schema.payments, invoice: schema.invoices })
      .from(schema.orders)
      .leftJoin(schema.payments, eq(schema.payments.orderId, schema.orders.id))
      .leftJoin(schema.invoices, eq(schema.invoices.orderId, schema.orders.id))
      .where(eq(schema.orders.registrationId, id)),
    db.select().from(schema.proofs).where(eq(schema.proofs.registrationId, id)).orderBy(desc(schema.proofs.createdAt)),
    db.select().from(schema.shipments).where(eq(schema.shipments.registrationId, id)),
    db.select().from(schema.auditLog).where(and(eq(schema.auditLog.entity, "registration"), eq(schema.auditLog.entityId, id))).orderBy(desc(schema.auditLog.createdAt)),
  ]);
  const links = new Map(await Promise.all(proofs.filter((p) => p.filePath).map(async (p) => [p.id, await privateLink(p.filePath!)] as const)));
  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Panel title={`${event.title}, ${r.distanceKm} km`}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
          {[
            ["Status", r.status.replace(/_/g, " ")],
            ["Runner", profile?.fullName ?? "Deleted account"],
            ["Email", email ?? ""],
            ["Phone", profile?.phone ?? ""],
            ["Bib", [r.bibNumber, r.bibName].filter(Boolean).join(", ")],
            ["T-shirt", r.tshirtSize ?? "None"],
            ["Proof by", r.proofDeadline ? formatDay(r.proofDeadline) : "Not paid yet"],
            ["Terms accepted", r.termsVersionAccepted],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-2">{k}</dt>
              <dd className="font-medium break-words">{v}</dd>
            </div>
          ))}
        </dl>
        {r.userId ? (
          <Link href={`/admin/users/${r.userId}`} className="mt-5 inline-block text-[14px] font-semibold text-link underline">
            Open the account
          </Link>
        ) : null}
      </Panel>
      <Panel title="Payments">
        <ul className="flex flex-col gap-3 text-[14px]">
          {payments.map(({ order, payment, invoice }) => (
            <li key={payment?.id ?? order.id}>
              <span className="font-semibold">
                {formatRupees(payment?.amountPaise ?? order.totalPaise)}, {payment?.status ?? (r.passId ? "covered by a pass" : order.status)}
              </span>
              <span className="block break-all text-ink-2">{[invoice?.invoiceNumber, payment?.razorpayPaymentId].filter(Boolean).join(", ")}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel
        title="Proof"
        action={
          proofs.some((p) => p.status === "in_review") ? (
            <Link href={`/admin/proofs?registration=${id}`} className="text-[14px] font-semibold text-link underline">
              Review it
            </Link>
          ) : null
        }
      >
        {proofs.length === 0 ? <p className="text-ink-2">Nothing sent yet.</p> : null}
        <ul className="flex flex-col gap-4 text-[14px]">
          {proofs.map((p) => {
            const href = p.url ?? links.get(p.id);
            return (
              <li key={p.id}>
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold">
                    {Number(p.claimedDistanceKm)} km, {formatDateOnly(p.activityDate)}
                  </span>
                  <ProofBadge status={p.status} />
                </span>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-link underline">
                    {p.url ? "Open the activity" : "Open the screenshot"}
                  </a>
                ) : null}
                {p.reason ? <span className="block text-ink-2">{p.reason}</span> : null}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Shipments">
        {shipments.length === 0 ? <p className="text-ink-2">Created when the proof is approved.</p> : null}
        <ul className="flex flex-col gap-3 text-[14px]">
          {shipments.map((s) => (
            <li key={s.id}>
              <span className="font-semibold">{s.status.replace(/_/g, " ")}</span>
              <span className="block text-ink-2">{[s.replacesId ? "Replacement" : null, s.courier, s.awbNumber].filter(Boolean).join(", ")}</span>
            </li>
          ))}
        </ul>
      </Panel>
      {["registered", "proof_submitted", "expired"].includes(r.status) ? (
        <Panel title="Give more time">
          <AdminForm action={extendDeadline.bind(null, r.id)} submit="Extend the deadline">
            <Field label="New last day" name="day" type="date" />
            <Field label="Reason" name="reason" hint="Kept in the audit log." />
          </AdminForm>
        </Panel>
      ) : null}
      {log.length ? (
        <Panel title="Changes">
          <ul className="flex flex-col gap-2 text-[14px]">
            {log.map((l) => (
              <li key={l.id}>
                {formatDay(l.createdAt)}: {l.action.replace(/_/g, " ")}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}
