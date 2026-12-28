/** Sending and reviewing proof. Takes the database, so the tests run it on PGlite. */
import { and, count, desc, eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/seed";
import { istDate } from "@/lib/event-status";
import { addressSnapshot } from "@/lib/orders/orders";
import { activityDateProblem, canSubmitProof, coversDistance } from "./rules";

export class ProofError extends Error {}
const MAX_PROOFS = 30;

export type ProofInput = { claimedDistanceKm: number; activityDate: string } & ({ kind: "link"; url: string } | { kind: "screenshot"; filePath: string });

/** Unique violations look different in postgres-js and PGlite, and Drizzle wraps both. */
function breaksRule(error: unknown, constraint: string): boolean {
  for (let e = error; e instanceof Error; e = e.cause) if (e.message.includes(constraint) || (e as { constraint_name?: string }).constraint_name === constraint) return true;
  return false;
}

export async function submitProof(db: Db, userId: string, registrationId: string, input: ProofInput, now: Date) {
  try {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ registration: schema.registrations, event: schema.events })
        .from(schema.registrations)
        .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
        .where(and(eq(schema.registrations.id, registrationId), eq(schema.registrations.userId, userId)))
        .for("update", { of: schema.registrations });
      if (!row) throw new ProofError("We couldn’t find this registration.");
      if (!canSubmitProof(row.registration, now)) throw new ProofError("This run no longer takes proof.");
      const dateProblem = activityDateProblem(input.activityDate, row.event, istDate(now));
      if (dateProblem) throw new ProofError(dateProblem);
      const [{ n }] = await tx.select({ n: count() }).from(schema.proofs).where(eq(schema.proofs.registrationId, registrationId));
      if (n >= MAX_PROOFS) throw new ProofError("You’ve sent a lot of activities for this run. Please contact us.");
      await tx.insert(schema.proofs).values({
        registrationId,
        kind: input.kind,
        url: input.kind === "link" ? input.url : null,
        filePath: input.kind === "screenshot" ? input.filePath : null,
        claimedDistanceKm: String(input.claimedDistanceKm),
        activityDate: input.activityDate,
      });
      await tx.update(schema.registrations).set({ status: "proof_submitted" }).where(eq(schema.registrations.id, registrationId));
    });
  } catch (e) {
    if (breaksRule(e, "proofs_url_once")) throw new ProofError("This activity has already been used as proof. Each link counts once.");
    throw e;
  }
}

export type Decision =
  | { status: "approved"; distanceKm?: number }
  | { status: "needs_clearer_photo" | "rejected"; reason: string };

export type ReviewResult = { registrationId: string; userId: string | null; title: string; verified: boolean; medals: number | null };

/** One reviewer decision. When approved proofs cover the distance, the run is verified in the same step. */
export async function reviewProof(db: Db, reviewerId: string, proofId: string, decision: Decision, now: Date): Promise<ReviewResult> {
  return db.transaction(async (tx) => {
    const [proof] = await tx.select().from(schema.proofs).where(eq(schema.proofs.id, proofId));
    if (!proof) throw new ProofError("This proof no longer exists.");
    // Lock the registration, so two reviewers approving two proofs at once can't both miss the total.
    const [registration] = await tx.select().from(schema.registrations).where(eq(schema.registrations.id, proof.registrationId)).for("update");
    const [current] = await tx.select({ status: schema.proofs.status }).from(schema.proofs).where(eq(schema.proofs.id, proofId));
    if (current.status !== "in_review") throw new ProofError("Someone has already reviewed this proof.");
    if (registration.status !== "proof_submitted") throw new ProofError("This run is no longer waiting for proof.");
    if (registration.userId === reviewerId) throw new ProofError("You can’t review your own proof.");
    const [event] = await tx.select().from(schema.events).where(eq(schema.events.id, registration.eventId));

    const reason = decision.status === "approved" ? null : decision.reason.trim();
    if (reason !== null && reason.length < 5) throw new ProofError("Tell the runner why, so they can fix it.");
    await tx
      .update(schema.proofs)
      .set({
        status: decision.status,
        reason,
        reviewerId,
        reviewedAt: now,
        ...(decision.status === "approved" && decision.distanceKm ? { claimedDistanceKm: String(decision.distanceKm) } : {}),
      })
      .where(eq(schema.proofs.id, proofId));
    await tx.insert(schema.auditLog).values({ actorId: reviewerId, action: `proof_${decision.status}`, entity: "proof", entityId: proofId, details: { registrationId: registration.id, reason } });

    const approved = await tx
      .select({ km: schema.proofs.claimedDistanceKm })
      .from(schema.proofs)
      .where(and(eq(schema.proofs.registrationId, registration.id), eq(schema.proofs.status, "approved")));
    const verified = decision.status === "approved" && coversDistance(approved.map((p) => Number(p.km)), registration.distanceKm);
    const result = { registrationId: registration.id, userId: registration.userId, title: event.title, verified, medals: null };
    if (!verified) return result;

    await tx.update(schema.registrations).set({ status: "verified", verifiedAt: now }).where(eq(schema.registrations.id, registration.id));
    if (!registration.userId) return result; // the account was deleted: nobody to send a medal to
    await tx.insert(schema.shipments).values({ registrationId: registration.id, address: await addressSnapshot(tx, registration.userId) });
    await tx.insert(schema.certificates).values({ registrationId: registration.id, kind: "certificate", pdfUrl: `/api/documents/certificate/${registration.id}` }).onConflictDoNothing();
    if (!event.regionId) return result;
    await tx
      .insert(schema.collectedMedals)
      .values({ userId: registration.userId, regionId: event.regionId, registrationId: registration.id, collectedAt: now })
      .onConflictDoNothing({ target: [schema.collectedMedals.userId, schema.collectedMedals.regionId] });
    const [{ n }] = await tx.select({ n: count() }).from(schema.collectedMedals).where(eq(schema.collectedMedals.userId, registration.userId));
    return { ...result, medals: n };
  });
}

export async function proofsFor(db: Db, registrationId: string) {
  return db.select().from(schema.proofs).where(eq(schema.proofs.registrationId, registrationId)).orderBy(desc(schema.proofs.createdAt));
}
