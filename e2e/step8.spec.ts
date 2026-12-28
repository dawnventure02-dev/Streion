import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { buyRun, field, istToday, open, signedInRunner } from "./helpers";

/** Step 8: proof by link and by screenshot. Review itself is in step9.spec.ts. */
test.describe.configure({ timeout: 90_000 });

test("send a link and a screenshot, and see both in review", async ({ page }) => {
  const runner = await signedInRunner(page);
  await buyRun(page, 10);
  await open(page, "/dashboard/proof"); // one run waiting: straight to its page
  await page.waitForURL(/\/dashboard\/proof\/[0-9a-f-]{36}$/);

  await field(page, "Activity link").fill("https://example.com/run");
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText(/Use a link from Strava/)).toBeVisible();
  await expect(page.getByText("Enter the distance your app shows, like 10.2.")).toBeVisible();

  const activity = `https://www.strava.com/activities/${runner.mobile}`;
  await field(page, "Activity link").fill(`${activity}?utm_source=share`);
  await field(page, "Distance in km").fill("4.5");
  await field(page, "Date of the activity").fill(istToday());
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("Sent.", { exact: false })).toBeVisible();
  await expect(page.getByText("In review")).toHaveCount(1);

  // The same activity counts once, however the link is written.
  await field(page, "Activity link").fill(`strava.com/activities/${runner.mobile}/`);
  await field(page, "Distance in km").fill("5.5");
  await field(page, "Date of the activity").fill(istToday());
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("This activity has already been used as proof.", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Upload a screenshot" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "run.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not an image") });
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("We couldn’t read this file.", { exact: false })).toBeVisible();

  const png = await sharp({ create: { width: 300, height: 500, channels: 3, background: "#1c9488" } }).png().toBuffer();
  await page.locator('input[type="file"]').setInputFiles({ name: "run.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("In review")).toHaveCount(2);

  await open(page, "/dashboard");
  await expect(page.getByText("We’re checking your proof", { exact: false })).toBeVisible();
});

test("private files need a signed link, and the daily job answers", async ({ page, request }) => {
  expect((await request.get("/api/local-files/proofs/anything.jpg")).status()).toBe(403);
  expect((await request.put("/api/local-files/proofs/anything.jpg", { data: "x" })).status()).toBe(403);
  const daily = await page.request.get("/api/cron/daily");
  expect(daily.ok()).toBe(true);
  expect(await daily.json()).toMatchObject({ failed: 0 });
});
