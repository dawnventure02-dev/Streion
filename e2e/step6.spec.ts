import { expect, test, type Page } from "@playwright/test";
import { field, latestMail, open, signedInRunner } from "./helpers";

/** Step 6: checkout, the test payment (the same signed webhook Razorpay sends), success, failure and retry. */
test.describe.configure({ timeout: 90_000 });

const CHECKOUT = "/checkout/west?distance=21&activity=run&tshirt=1";

async function fillAddress(page: Page) {
  await field(page, "House, building and street").fill("Flat 12, Linking Road");
  await field(page, "PIN code").fill("400052");
  // The PIN lookup may answer at any moment (or never, offline), so set these after it.
  await page.waitForTimeout(500);
  await field(page, "City").fill("Mumbai");
  await field(page, "State").selectOption("Maharashtra");
}

test("logged-out visitors log in first and keep their choices", async ({ page }) => {
  await open(page, CHECKOUT);
  await expect(page).toHaveURL(`/login?next=${encodeURIComponent(CHECKOUT)}`);
});

test("a run is registered only after the payment: failed, then retried", async ({ page }) => {
  const runner = await signedInRunner(page);
  await open(page, CHECKOUT);
  await expect(page.getByText("Konkan and Sahyadri, 21 km run")).toBeVisible();

  // Nothing filled in: every problem is named, and no order is made.
  await page.getByRole("button", { name: "Pay ₹998" }).click();
  await expect(page.getByText("Choose a t-shirt size.")).toBeVisible();
  await expect(page.getByText("Tick this box to agree before you pay.")).toBeVisible();

  await page.getByRole("radio", { name: "M", exact: true }).check({ force: true });
  await fillAddress(page);
  await field(page, "I agree to the").check();
  await page.getByRole("button", { name: "Pay ₹998" }).click();
  await page.waitForURL("**/checkout/test-payment?order=*");

  await page.getByRole("button", { name: "Payment fails" }).click();
  await page.waitForURL("**/checkout/failed?order=*");
  await expect(page.getByRole("heading", { name: "Your payment didn’t go through" })).toBeVisible();
  const retryUrl = page.url();
  expect(await latestMail(page, runner.email)).toContain("We didn’t receive your payment");

  await open(page, retryUrl);
  await page.getByRole("button", { name: "Try the payment again" }).click();
  await page.waitForURL("**/checkout/test-payment?order=*");
  await page.getByRole("button", { name: "Payment succeeds" }).click();
  await page.waitForURL("**/checkout/success?order=*");
  await expect(page.getByRole("heading", { name: "You’re in!" })).toBeVisible();
  const mail = await latestMail(page, runner.email);
  expect(mail).toContain("Your 21 km is confirmed");
  expect(mail).toMatch(/STR\/\d\d-\d\d\/\d{5}/);

  // The failed page of a paid order leads to the confirmation, not to paying again.
  await open(page, retryUrl);
  await expect(page).toHaveURL(/\/checkout\/success/);
});

test("nobody can open another runner's order", async ({ page, browser }) => {
  await signedInRunner(page);
  await open(page, "/checkout/west?distance=5&activity=walk");
  await fillAddress(page);
  await field(page, "I agree to the").check();
  await page.getByRole("button", { name: "Pay ₹599" }).click();
  await page.waitForURL("**/checkout/test-payment?order=*");
  const order = new URL(page.url()).search;

  const other = await (await browser.newContext()).newPage();
  await signedInRunner(other);
  await other.goto(`/checkout/failed${order}`);
  await expect(other.getByText("This page could not be found.")).toBeVisible();
});

test("a forged webhook is refused, and a closed run cannot be bought", async ({ page, request }) => {
  const forged = await request.post("/api/razorpay/webhook", { data: { event: "payment.captured" }, headers: { "x-razorpay-signature": "0".repeat(64) } });
  expect(forged.ok()).toBe(false);
  await signedInRunner(page);
  await open(page, "/checkout/monsoon-miles-2027?distance=21&activity=run");
  await expect(page.getByRole("heading", { name: "This run isn’t open for registration" })).toBeVisible();
  await open(page, "/checkout/west?distance=7&activity=run");
  await expect(page.getByRole("heading", { name: "Choose your distance first" })).toBeVisible();
});

test("the passes page explains the season without a price, and checkout fits the screen", async ({ page }) => {
  await open(page, "/passes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One pass, the whole season");
  await expect(page.locator("body")).not.toContainText("₹");
  await signedInRunner(page);
  for (const path of ["/passes", CHECKOUT, "/checkout/pass/founders", "/checkout/board"]) {
    await open(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
