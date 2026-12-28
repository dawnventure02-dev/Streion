import type { Metadata } from "next";
import { and, asc, count, eq, ne } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import Link from "next/link";
import { Suspense } from "react";
import { saveDomains } from "@/app/(admin)/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { ProofDecision } from "@/components/admin/ProofDecision";
import { ACTIVITY_WORD, ProofBadge } from "@/components/dashboard/RunParts";
import { Empty, PageLoading, PageTitle, Panel } from "@/components/dashboard/Shell";
import { buttonClasses } from "@/components/ui/Button";
import { getDb, schema } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatDateOnly, formatDateRange, formatDay, plural } from "@/lib/format";
import { privateLink } from "@/lib/storage";
import { TextArea } from "@/components/ui/TextArea";

export const metadata: Metadata = { title: "Proof queue" };

export default function ProofQueuePage({ searchParams }: PageProps<"/admin/proofs">) {
  return (
    <>
      <PageTitle title="Proof queue">Oldest first. Check the distance, the date and the name.</PageTitle>
      <Suspense fallback={<PageLoading />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** ?registration= shows that runner's proof first (linked from the registration page). */
async function Queue({ searchParams }: Pick<PageProps<"/admin/proofs">, "searchParams">) {
  const user = await requireRole(["admin", "reviewer"], "/admin/proofs");
  const { registration } = await searchParams;
  const only = typeof registration === "string" && /^[0-9a-f-]{36}$/i.test(registration) ? eq(schema.proofs.registrationId, registration) : undefined;
  const db = await getDb();
  const waiting = eq(schema.proofs.status, "in_review");
  const [[{ n }], [next], domains] = await Promise.all([
    db.select({ n: count() }).from(schema.proofs).where(waiting),
    db
      .select({ proof: schema.proofs, registration: schema.registrations, event: schema.events, name: schema.profiles.fullName, email: authUsers.email })
      .from(schema.proofs)
      .innerJoin(schema.registrations, eq(schema.registrations.id, schema.proofs.registrationId))
      .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
      .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.registrations.userId))
      .innerJoin(authUsers, eq(authUsers.id, schema.registrations.userId))
      .where(and(waiting, only))
      .orderBy(asc(schema.proofs.createdAt))
      .limit(1),
    db.select({ domain: schema.allowedProofDomains.domain }).from(schema.allowedProofDomains).orderBy(asc(schema.allowedProofDomains.domain)),
  ]);
  const others = next
    ? await db
        .select()
        .from(schema.proofs)
        .where(and(eq(schema.proofs.registrationId, next.registration.id), ne(schema.proofs.id, next.proof.id)))
        .orderBy(asc(schema.proofs.createdAt))
    : [];
  const image = next?.proof.filePath ? await privateLink(next.proof.filePath) : null;

  return (
    <div className="flex flex-col gap-6">
      {next ? (
        <>
          <p className="font-semibold">{plural(n, "proof")} waiting</p>
          <div key={next.proof.id} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Panel title={next.proof.kind === "link" ? "Activity link" : "Screenshot"}>
              {next.proof.url ? (
                <>
                  <p className="mb-4 break-all text-ink-2">{next.proof.url}</p>
                  <a href={next.proof.url} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
                    Open the activity
                  </a>
                </>
              ) : image ? (
                // eslint-disable-next-line @next/next/no-img-element -- a private link that lasts five minutes: nothing to optimise or cache
                <img src={image} alt="The runner’s screenshot" className="max-h-[70vh] max-w-full rounded-input border border-line" />
              ) : (
                <p className="text-error-ink">The file is missing. Ask for it again.</p>
              )}
            </Panel>
            <div className="flex flex-col gap-6">
              <Panel title={next.event.title}>
                <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
                  {[
                    ["Runner", next.name],
                    ["Email", next.email ?? ""],
                    ["Registered for", `${next.registration.distanceKm} km ${ACTIVITY_WORD[next.registration.activity]}`],
                    ["Says", `${Number(next.proof.claimedDistanceKm)} km on ${formatDateOnly(next.proof.activityDate)}`],
                    ["Run window", formatDateRange(next.event.runWindowStart, next.event.runWindowEnd)],
                    ["Sent", formatDay(next.proof.createdAt)],
                  ].map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-ink-2">{k}</dt>
                      <dd className="font-medium break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                {others.length ? (
                  <ul className="mt-5 flex flex-col gap-2 border-t border-line pt-4 text-[14px]">
                    {others.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3">
                        {Number(p.claimedDistanceKm)} km, {formatDateOnly(p.activityDate)} <ProofBadge status={p.status} />
                      </li>
                    ))}
                  </ul>
                ) : null}
                {user.role === "admin" ? (
                  <Link href={`/admin/registrations/${next.registration.id}`} className="mt-5 inline-block text-[14px] font-semibold text-link underline">
                    Open the registration
                  </Link>
                ) : null}
              </Panel>
              <Panel title="Decision">
                <ProofDecision proofId={next.proof.id} distance={Number(next.proof.claimedDistanceKm)} />
              </Panel>
            </div>
          </div>
        </>
      ) : (
        <Empty title="All caught up">New proofs show here as runners send them.</Empty>
      )}
      {user.role === "admin" ? (
        <Panel title="Accepted apps" note="Links from these websites count as proof.">
          <AdminForm action={saveDomains} submit="Save apps">
            <TextArea label="One website per line" name="domains" defaultValue={domains.map((d) => d.domain).join("\n")} />
          </AdminForm>
        </Panel>
      ) : null}
    </div>
  );
}
