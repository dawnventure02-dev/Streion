import "server-only";

/** The public help address (SUPPORT_EMAIL). Shown on the Contact and policy pages, and gets a copy of each enquiry. */
export function supportEmail(): string | null {
  const email = process.env.SUPPORT_EMAIL?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
