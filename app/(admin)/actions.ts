"use server";

import { eq } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { AdminState } from "@/components/admin/AdminForm";
import { getDb, schema } from "@/db";
import type { Db } from "@/db/seed";
import { parseAnnouncement, parseDomains, parseEvent, parseExtra, parseRupees, parseTracking } from "@/lib/admin/rules";
import * as admin from "@/lib/admin/service";
import { requireRole, siteOrigin, type CurrentUser } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { moveFile } from "@/lib/storage";
import { parseDistance } from "@/lib/proofs/rules";
import { ProofError, reviewProof, type Decision } from "@/lib/proofs/service";

/** Admin actions. Each checks the role first; lib/admin/service.ts writes the audit log. */

type Tag = "events" | "products" | "announcements" | "gallery" | "reviews";
const reader = (fd: FormData) => (name: string) => String(fd.get(name) ?? "");
const fail = (message: string): AdminState => ({ ok: false, message });

async function perform(roles: ("admin" | "reviewer")[], work: (db: Db, user: CurrentUser) => Promise<string | { error: string }>, tags: Tag[] = []): Promise<AdminState> {
  const user = await requireRole(roles);
  try {
    const result = await work(await getDb(), user);
    if (typeof result !== "string") return fail(result.error);
    for (const tag of tags) updateTag(tag);
    refresh();
    return { ok: true, message: result };
  } catch (e) {
    if (e instanceof admin.AdminError || e instanceof ProofError) return fail(e.message);
    throw e;
  }
}

async function emailOf(db: Db, userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const [user] = await db.select({ email: authUsers.email }).from(authUsers).where(eq(authUsers.id, userId));
  return user?.email ?? null;
}

export async function decideProof(proofId: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin", "reviewer"], async (db, user) => {
    const get = reader(fd);
    const status = get("status");
    let decision: Decision;
    if (status === "approved") {
      const distanceKm = parseDistance(get("distance"));
      if (distanceKm === null) return { error: "Enter the distance the proof shows." };
      decision = { status, distanceKm };
    } else if (status === "needs_clearer_photo" || status === "rejected") decision = { status, reason: get("reason").trim() };
    else return { error: "Choose a decision." };

    const result = await reviewProof(db, user.id, proofId, decision, new Date());
    const email = await emailOf(db, result.userId);
    if (email) {
      const origin = await siteOrigin();
      if (decision.status !== "approved") await sendEmail(email, messages.proofNeedsWork(origin, result.title, decision.status, decision.reason, result.registrationId));
      else if (result.verified) await sendEmail(email, messages.verified(origin, result.title, result.medals));
    }
    return result.verified ? "Approved. The run is complete and its medal is ready to pack." : "Saved.";
  });
}

export async function extendDeadline(registrationId: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin"], async (db, user) => {
    const get = reader(fd);
    const reason = get("reason").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(get("day"))) return { error: "Choose the new last day." };
    if (reason.length < 5) return { error: "Write why, for the audit log." };
    await admin.extendDeadline(db, user.id, registrationId, get("day"), reason, new Date());
    return "The deadline is extended.";
  });
}

export async function moveShipment(shipmentId: string, to: admin.ShipmentStep, _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin"], async (db, user) => {
    const tracking = to === "shipped" ? parseTracking(reader(fd)) : null;
    if (tracking && !tracking.ok) return { error: tracking.error };
    const details = tracking?.ok ? tracking.value : undefined;
    const shipment = await admin.moveShipment(db, user.id, shipmentId, to, new Date(), details);
    if (to === "shipped" || to === "delivered") {
      const { email, name } = await recipient(db, shipment);
      if (email) {
        const origin = await siteOrigin();
        await sendEmail(email, details ? messages.shipped(origin, name, details.courier, details.awbNumber) : messages.delivered(origin, name));
      }
    }
    return { packed: "Marked as packed.", shipped: "Shipped. The runner has the tracking number.", out_for_delivery: "Updated.", delivered: "Marked as delivered." }[to];
  });
}

async function recipient(db: Db, shipment: { registrationId: string | null; orderId: string | null }) {
  if (shipment.registrationId) {
    const [row] = await db
      .select({ userId: schema.registrations.userId, title: schema.events.title })
      .from(schema.registrations)
      .innerJoin(schema.events, eq(schema.events.id, schema.registrations.eventId))
      .where(eq(schema.registrations.id, shipment.registrationId));
    return { email: await emailOf(db, row?.userId ?? null), name: `${row?.title} medal` };
  }
  const [order] = await db.select({ userId: schema.orders.userId }).from(schema.orders).where(eq(schema.orders.id, shipment.orderId!));
  return { email: await emailOf(db, order?.userId ?? null), name: "Sunrise to Starlight board" };
}

export async function replaceShipment(shipmentId: string): Promise<AdminState> {
  return perform(["admin"], async (db, user) => {
    await admin.replaceShipment(db, user.id, shipmentId);
    return "A replacement is ready to pack.";
  });
}

export async function saveEvent(eventId: string | null, _prev: AdminState, fd: FormData): Promise<AdminState> {
  let id = eventId;
  const state = await perform(
    ["admin"],
    async (db, user) => {
      const parsed = parseEvent(reader(fd));
      if (!parsed.ok) return parsed;
      id = await admin.saveEvent(db, user.id, eventId, parsed.value);
      return "Saved.";
    },
    ["events"],
  );
  if (state?.ok && !eventId) redirect(`/admin/events/${id}`);
  return state;
}

export async function saveExtra(eventId: string, id: string | null, _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(
    ["admin"],
    async (db, user) => {
      const parsed = parseExtra(reader(fd));
      if (!parsed.ok) return parsed;
      await admin.saveExtra(db, user.id, eventId, id, parsed.value);
      return "Saved.";
    },
    ["events"],
  );
}

export async function deleteExtra(eventId: string, kind: "postcard" | "question", id: string): Promise<AdminState> {
  return perform(
    ["admin"],
    async (db, user) => {
      await admin.deleteExtra(db, user.id, eventId, kind === "postcard" ? "postcard" : "question", id);
      return "Deleted.";
    },
    ["events"],
  );
}

export async function savePrice(eventId: string | null, kind: "entry" | "addon_tshirt" | "board" | "founders_pass" | "series_pass", _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(
    ["admin"],
    async (db, user) => {
      const paise = parseRupees(String(fd.get("price") ?? ""));
      if (paise === null) return { error: "Enter a price in rupees, like 599." };
      const forEvent = kind === "entry" || kind === "addon_tshirt";
      if (forEvent !== Boolean(eventId)) return { error: "This product isn’t set up yet." };
      const target = forEvent ? { eventId: eventId!, kind } : { eventId: null, kind };
      await admin.savePrice(db, user.id, target as Parameters<typeof admin.savePrice>[2], paise, fd.get("isActive") === "on");
      return "Saved. New checkouts use this price.";
    },
    ["products"],
  );
}

export async function saveAnnouncement(_prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(
    ["admin"],
    async (db, user) => {
      const parsed = parseAnnouncement(reader(fd));
      if (!parsed.ok) return parsed;
      await admin.saveAnnouncement(db, user.id, parsed.value);
      return "Added.";
    },
    ["announcements"],
  );
}

export async function deleteAnnouncement(id: string): Promise<AdminState> {
  return perform(["admin"], async (db, user) => (await admin.deleteAnnouncement(db, user.id, id), "Deleted."), ["announcements"]);
}

export async function setFeatured(_prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin"], async (db, user) => (await admin.setFeatured(db, user.id, String(fd.get("eventId") ?? "") || null), "Saved."), ["events"]);
}

export async function moderate(kind: "review" | "photo", id: string, status: "approved" | "hidden"): Promise<AdminState> {
  return perform(
    ["admin", "reviewer"],
    async (db, user) => {
      if (status !== "approved" && status !== "hidden") return { error: "Choose approve or hide." };
      await admin.moderate(db, user.id, kind === "review" ? "review" : "photo", id, status, (path) => moveFile(path, status === "approved" ? "gallery" : "proofs"));
      return status === "approved" ? "Approved." : "Hidden.";
    },
    ["reviews", "gallery"],
  );
}

export async function setRole(userId: string, _prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin"], async (db, user) => {
    const role = (["runner", "reviewer", "admin"] as const).find((r) => r === fd.get("role"));
    if (!role) return { error: "Choose a role." };
    await admin.setRole(db, user.id, userId, role);
    return "Saved.";
  });
}

export async function saveDomains(_prev: AdminState, fd: FormData): Promise<AdminState> {
  return perform(["admin"], async (db, user) => {
    const parsed = parseDomains(String(fd.get("domains") ?? ""));
    if (!parsed.ok) return parsed;
    await admin.setProofDomains(db, user.id, parsed.value);
    return "Saved.";
  });
}
