import { expect, test } from "@playwright/test";
import { buyRun, expectNoSidewaysScroll, field, logIn, open, signedInRunner } from "./helpers";

/** Step 7: the dashboard. Counts are out of 8, never kilometres, and no page shows a price. */
test.describe.configure({ timeout: 90_000 });

const PAGES = ["/dashboard", "/dashboard/runs", "/dashboard/proof", "/dashboard/postcards", "/dashboard/shipments", "/dashboard/certificates", "/dashboard/history", "/dashboard/profile"];

test("a new runner is pointed to their first run, and every page fits the screen", async ({ page }) => {
  await signedInRunner(page);
  await expect(page.getByRole("heading", { name: "Choose your first run" })).toBeVisible();
  await expectNoSidewaysScroll(page, PAGES);
});

test("a registered run shows on every page, without prices", async ({ page }) => {
  await signedInRunner(page);
  await buyRun(page, 10);
  await open(page, "/dashboard");
  await expect(page.getByText("0/8", { exact: true })).toBeVisible();
  await expect(page.getByText("1/8", { exact: true })).toBeVisible();
  await expect(page.getByText(/left to submit proof|Last day to submit proof/)).toBeVisible();
  await expectNoSidewaysScroll(page, PAGES);
  for (const path of PAGES) {
    await open(page, path);
    await expect(page.locator("main"), path).not.toContainText("₹");
  }
  await open(page, "/dashboard/runs?show=registered");
  await expect(page.getByRole("cell", { name: "From the White Rann to the Gateway" })).toBeVisible();
  await open(page, "/dashboard/postcards");
  await expect(page.getByRole("heading", { level: 3 }).first()).toBeVisible();
  await open(page, "/dashboard/history");
  await expect(page.getByText(/Receipt STR\//)).toBeVisible();
});

test("profile: change details and settings, download the data, delete the account", async ({ page }) => {
  const runner = await signedInRunner(page);
  await open(page, "/dashboard/profile");
  await field(page, "Name on your e-bib").fill("AARAV S");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  const reminders = page.getByRole("switch", { name: "Email reminders before deadlines" });
  await expect(reminders).toBeChecked();
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByText("Email reminders before deadlines").click();
  await saved;
  await open(page, "/dashboard/profile");
  await expect(reminders).not.toBeChecked();
  await expect(field(page, "Name on your e-bib")).toHaveValue("AARAV S");

  const zip = await page.request.get("/api/account/export");
  expect(zip.headers()["content-type"]).toBe("application/zip");
  expect((await zip.body()).toString("latin1")).toContain(runner.email);

  await field(page, "Type your email to confirm").fill("someone@example.com");
  await page.getByRole("button", { name: "Delete my account for good" }).click();
  await expect(page.getByText("This doesn’t match your account’s email.")).toBeVisible();
  await field(page, "Type your email to confirm").fill(runner.email);
  await page.getByRole("button", { name: "Delete my account for good" }).click();
  await page.waitForURL("**/account-deleted");
  expect((await page.request.get("/api/account/export")).status()).toBe(401);
  await logIn(page, runner.email);
  await expect(page.getByText("That password doesn’t match this account.", { exact: false })).toBeVisible();
});
