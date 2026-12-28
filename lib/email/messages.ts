/** The wording of every email (docs/SPEC.md, "Emails and WhatsApp messages"). Pure functions. */
import { formatDateRange, formatDay } from "@/lib/format";
import { PASSES, type PassKind } from "@/lib/passes";
import type { Message } from "./render";

export type RunInfo = {
  title: string;
  distanceKm: number;
  runWindowStart: string;
  runWindowEnd: string;
  proofDeadline: Date;
  bibNumber: string | null;
};

const FINAL = "All registrations are final: no returns or refunds.";
const by = (deadline: Date) => `${formatDay(deadline)}, 11:59 pm IST`;

export const messages = {
  registrationConfirmed: (origin: string, run: RunInfo, invoiceNumber: string | null, hasPostcards: boolean): Message => ({
    subject: `You’re in: ${run.title}`,
    lines: [
      `Your ${run.distanceKm} km is confirmed. Your bib number is ${run.bibNumber}.`,
      `Run any day, ${formatDateRange(run.runWindowStart, run.runWindowEnd)}, in one go or across several days.`,
      `Then send your proof by ${by(run.proofDeadline)}: a shared activity link or a screenshot.`,
      hasPostcards ? "Your postcards are open too: short stories about the places on your route." : "",
      invoiceNumber ? `Your receipt number is ${invoiceNumber}. Download it, and your e-bib, from your dashboard.` : "Your e-bib is on your dashboard.",
    ].filter(Boolean),
    action: { label: "Open my dashboard", url: `${origin}/dashboard` },
    footnote: FINAL,
  }),
  passConfirmed: (origin: string, kind: PassKind, number: number, invoiceNumber: string | null): Message => ({
    subject: `Your ${PASSES[kind].name} is number ${number}`,
    lines: [
      `It pays your entry for ${PASSES[kind].regions.length} medals this season.`,
      "When each run opens, register for it as usual: your pass covers the entry. You still complete each run in its own window.",
      "If you miss one medal, your pass carries over once into the catch-up window, 1 to 14 March 2028.",
      invoiceNumber ? `Your receipt number is ${invoiceNumber}.` : "",
    ].filter(Boolean),
    action: { label: "See the season", url: `${origin}/events` },
    footnote: FINAL,
  }),
  boardConfirmed: (origin: string, invoiceNumber: string | null): Message => ({
    subject: "Your board is on its way soon",
    lines: ["All eight regions, one map. We’ll pack your Sunrise to Starlight board and email you the tracking link.", invoiceNumber ? `Your receipt number is ${invoiceNumber}.` : ""].filter(Boolean),
    action: { label: "Track it", url: `${origin}/dashboard/shipments` },
  }),
  paymentFailed: (origin: string, what: string, orderId: string): Message => ({
    subject: "Your payment didn’t go through",
    lines: [`We didn’t receive your payment for ${what}.`, "If money left your account, your bank returns it automatically, usually within 5 to 7 working days."],
    action: { label: "Try again", url: `${origin}/checkout/failed?order=${orderId}` },
  }),
  runStartsToday: (origin: string, run: RunInfo): Message => ({
    subject: `Your run starts today: ${run.title}`,
    lines: [`The run window is open until ${formatDateRange(run.runWindowEnd, run.runWindowEnd).replace(/^\d+ to /, "")}. Complete your ${run.distanceKm} km any day before then.`, `Send your proof by ${by(run.proofDeadline)}.`],
    action: { label: "Open my dashboard", url: `${origin}/dashboard` },
  }),
  proofReminder: (origin: string, run: RunInfo, days: 7 | 2 | 0, registrationId: string): Message => ({
    subject: days === 0 ? `Today is the last day to send your proof: ${run.title}` : `${days} days left to send your proof: ${run.title}`,
    lines: [`Your deadline is ${by(run.proofDeadline)}. Paste an activity link or upload a screenshot, and we do the rest.`],
    action: { label: "Submit proof", url: `${origin}/dashboard/proof/${registrationId}` },
    footnote: `After the deadline the run closes without a medal. ${FINAL}`,
  }),
  proofNeedsWork: (origin: string, title: string, status: "needs_clearer_photo" | "rejected", reason: string, registrationId: string): Message => ({
    subject: status === "rejected" ? `We couldn’t accept your proof: ${title}` : `We need a clearer photo: ${title}`,
    lines: [`The reviewer said: ${reason}`, "You can send another activity link or screenshot before your deadline."],
    action: { label: "Send proof again", url: `${origin}/dashboard/proof/${registrationId}` },
  }),
  verified: (origin: string, title: string, collected: number | null): Message => ({
    subject: collected === null ? `Proof approved: ${title}` : `Medal collected: ${collected} of 8`,
    lines: [`Your proof for ${title} is approved. Well run.`, "Your e-certificate is ready, and we’re packing your medal. We’ll email you the tracking link."],
    action: { label: "Get my certificate", url: `${origin}/dashboard/certificates` },
  }),
  shipped: (origin: string, what: string, courier: string, awb: string): Message => ({
    subject: `On its way: ${what}`,
    lines: [`We’ve handed it to ${courier}. The tracking number is ${awb}.`],
    action: { label: "Track my parcel", url: `${origin}/dashboard/shipments` },
  }),
  enquiry: (origin: string, from: string): Message => ({
    subject: "A new message on Streion",
    lines: [`Someone wrote to us from ${from}. Read it in the admin panel.`],
    action: { label: "Open messages", url: `${origin}/admin/messages` },
  }),
  delivered: (origin: string, what: string): Message => ({
    subject: `Delivered: ${what}`,
    lines: ["Your medal should be with you. If it arrived damaged, report it from your dashboard within 48 hours, with a photo.", "How was your run? A short review helps other runners choose, and we’d love a photo for the gallery."],
    action: { label: "Write a review", url: `${origin}/dashboard/share` },
  }),
  expired: (origin: string, title: string): Message => ({
    subject: `Your run has closed: ${title}`,
    lines: ["The proof deadline has passed and we didn’t have approved proof for the full distance, so this run closes without a medal.", FINAL],
    action: { label: "Read the Terms", url: `${origin}/terms#refunds` },
  }),
  eventOpen: (origin: string, title: string, slug: string): Message => ({
    subject: `It’s open: ${title}`,
    lines: [`You asked us to tell you when ${title} opens. Registrations are open now.`],
    action: { label: "See the run", url: `${origin}/events/${slug}` },
    footnote: "This is the only email you’ll get for this request.",
  }),
};
