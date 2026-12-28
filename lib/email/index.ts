import "server-only";
import { authMode } from "@/lib/auth/config";
import { addToOutbox } from "@/lib/outbox";
import { renderEmail, type Message } from "./render";

/**
 * Every email the site sends itself (Supabase sends log-in codes and reset links).
 * With RESEND_API_KEY and EMAIL_FROM set it goes through Resend; in local mode it goes to /dev/outbox.
 * Returns whether it was accepted. It never throws: a payment must not fail because an email did.
 */
export async function sendEmail(to: string, message: Message): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const { text, html } = renderEmail(message);
  if (!key || !from) {
    if (authMode() === "local") {
      addToOutbox(to, message.subject, text);
      return true;
    }
    console.error(`[streion] Email not sent, RESEND_API_KEY or EMAIL_FROM is missing: "${message.subject}"`);
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: message.subject, text, html }),
      signal: AbortSignal.timeout(10_000),
    });
    // The status only: error bodies can repeat the address, and logs must stay free of personal data.
    if (!response.ok) console.error(`[streion] Resend refused "${message.subject}" with status ${response.status}`);
    return response.ok;
  } catch {
    console.error(`[streion] Resend could not be reached for "${message.subject}"`);
    return false;
  }
}
