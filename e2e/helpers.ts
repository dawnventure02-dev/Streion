import { expect, type Page } from "@playwright/test";

/** Shared by the specs that need an account. Emails are read from the local outbox (/dev/outbox). */

export const PASSWORD = "sunrise2027";

/**
 * After a client-side navigation Next.js keeps the previous page mounted but hidden, so the
 * same label can appear twice. Only the visible one counts.
 */
export const field = (page: Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true });

/** A fresh runner per test, so tests can run in parallel on one server. */
export function newRunner() {
  const id = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  // Mobile numbers must be unique too: 9 + nine digits from the id.
  const mobile = `9${id.slice(-9).padStart(9, "0")}`;
  return { name: "Aarav Sharma", email: `runner${id}@example.com`, mobile };
}

/**
 * Load a page and wait until React has hydrated it. Not "networkidle": after a log-in redirect,
 * Next.js can leave a background prefetch open for about 25 seconds, which delays network idle.
 */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return main !== null && Object.keys(main).some((key) => key.startsWith("__reactFiber"));
  });
}

/** The newest email to `to` in the local outbox. */
export async function latestMail(page: Page, to: string) {
  await open(page, "/dev/outbox");
  const mail = page.getByTestId("outbox-mail").filter({ has: page.getByTestId("outbox-to").getByText(to, { exact: true }) }).first();
  return (await mail.getByTestId("outbox-body").textContent()) ?? "";
}

export async function latestCode(page: Page, to: string) {
  const code = /\b(\d{6})\b/.exec(await latestMail(page, to))?.[1];
  expect(code, `a code was emailed to ${to}`).toBeTruthy();
  return code!;
}

export async function signUp(page: Page, runner: ReturnType<typeof newRunner>, password = PASSWORD) {
  await open(page, "/signup");
  await field(page, "Full name").fill(runner.name);
  await field(page, "Email", true).fill(runner.email);
  await field(page, "Mobile number, 10 digits after +91").fill(runner.mobile);
  await field(page, "Password", true).fill(password);
  await field(page, "I am 18 or older").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/verify");
}

export async function enterCode(page: Page, email: string) {
  const code = await latestCode(page, email);
  await open(page, "/verify");
  await field(page, "6-digit code").fill(code);
  await page.getByRole("button", { name: "Continue" }).click();
}

export async function logIn(page: Page, identifier: string, password = PASSWORD) {
  await open(page, "/login");
  await field(page, "Email or mobile number").fill(identifier);
  await field(page, "Password", true).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

export async function logOut(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL((url) => url.pathname === "/");
}

/** A signed-in runner on the dashboard. `email` picks a role: admin...@streion.test is an admin locally. */
export async function signedInRunner(page: Page, email?: string) {
  const runner = newRunner();
  if (email) runner.email = email;
  await signUp(page, runner);
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  return runner;
}

/** Register for the open test run (West, "run it any day around today") and pay with the test payment. */
export async function buyRun(page: Page, distanceKm: 5 | 10 | 21 = 5) {
  await open(page, `/checkout/west?distance=${distanceKm}&activity=run`);
  await field(page, "House, building and street").fill("Flat 12, Linking Road");
  await field(page, "PIN code").fill("400052");
  await page.waitForTimeout(500);
  await field(page, "City").fill("Mumbai");
  await field(page, "State").selectOption("Maharashtra");
  await field(page, "I agree to the").check();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await page.waitForURL("**/checkout/test-payment?order=*");
  await page.getByRole("button", { name: "Payment succeeds" }).click();
  await page.waitForURL("**/checkout/success?order=*");
}

/** Today in India, "YYYY-MM-DD". */
export const istToday = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

export async function expectNoSidewaysScroll(page: Page, paths: readonly string[]) {
  for (const path of paths) {
    await open(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
}
