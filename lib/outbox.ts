import "server-only";

/**
 * Emails "sent" while no provider is set up (local development and tests). Shown at /dev/outbox and
 * printed in the terminal. Lives in this process, so a restart empties it.
 */
export type OutboxMail = { to: string; subject: string; body: string; sentAt: Date };

const MAX = 500;
const box = ((globalThis as unknown as { streionOutbox?: OutboxMail[] }).streionOutbox ??= []);

export function addToOutbox(to: string, subject: string, body: string) {
  box.push({ to, subject, body, sentAt: new Date() });
  if (box.length > MAX) box.shift();
  console.info(`[streion] Local email to ${to}: ${subject}\n${body}`);
}

/** The newest emails first. */
export function localOutbox(): readonly OutboxMail[] {
  return [...box].reverse();
}
