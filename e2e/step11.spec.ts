import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { buyRun, field, istToday, open, signedInRunner } from "./helpers";

/** Step 11: reviews and photos go public only after approval, the enquiry forms reach the admin panel, and no link is broken. */
test.describe.configure({ timeout: 120_000 });

test("a finisher's review and photo appear after approval, and disappear when deleted", async ({ page, browser, isMobile }) => {
  test.skip(isMobile, "one full run is enough");
  const runner = await signedInRunner(page);
  await open(page, "/dashboard/share");
  await expect(page.getByText("Finish a run first")).toBeVisible();
  await buyRun(page, 5);
  await open(page, "/dashboard/proof");
  await page.waitForURL(/\/dashboard\/proof\/.+/);
  const registration = new URL(page.url()).pathname.split("/").pop()!;
  await field(page, "Activity link").fill(`https://www.strava.com/activities/${runner.mobile}`);
  await field(page, "Distance in km").fill("5");
  await field(page, "Date of the activity").fill(istToday());
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("Sent.", { exact: false })).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await signedInRunner(admin, `admin${Date.now()}s11@streion.test`);
  await open(admin, `/admin/proofs?registration=${registration}`);
  await admin.getByRole("button", { name: "Approve (A)" }).click();
  await expect(admin.getByText("All caught up")).toBeVisible();

  const words = `The train really slides ${runner.mobile}.`;
  const caption = `Sea face ${runner.mobile}`;
  await open(page, "/dashboard/share");
  await page.getByRole("button", { name: "Send review" }).click();
  await expect(page.getByText("Choose 1 to 5 stars.")).toBeVisible();
  await page.getByRole("radio", { name: "5 stars" }).check({ force: true });
  await field(page, "Your review").fill(words);
  await page.getByRole("button", { name: "Send review" }).click();
  await expect(page.getByText("Being checked")).toBeVisible();

  const image = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#7fb4e3" } }).jpeg().toBuffer();
  await page.locator('#photo input[type="file"]').setInputFiles({ name: "run.jpg", mimeType: "image/jpeg", buffer: image });
  await field(page, "What does it show?").selectOption("finish");
  await field(page, "Caption").fill(caption);
  await page.getByRole("button", { name: "Send photo" }).click();
  await expect(page.getByText("We can only show your photo if you agree.")).toBeVisible();
  await field(page, "Show this photo").check(); // the file and the other fields are still there
  await page.getByRole("button", { name: "Send photo" }).click();
  await expect(page.getByText("Your photos")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await open(visitor, "/reviews");
  await expect(visitor.getByText(words, { exact: false })).toHaveCount(0);
  await open(visitor, "/gallery");
  await expect(visitor.getByText(caption)).toHaveCount(0);

  await open(admin, "/admin/moderation");
  for (const text of [words, caption]) {
    const item = admin.locator("li").filter({ hasText: text }).filter({ visible: true });
    await item.getByRole("button", { name: "Approve" }).click();
    await expect(item).toHaveCount(0);
  }
  await expect(async () => {
    await open(visitor, "/reviews");
    await expect(visitor.getByText(words, { exact: false })).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await expect(visitor.getByText("Aarav S.").first()).toBeVisible();
  await expect(visitor.locator("main")).not.toContainText("Sharma");
  // Pages being built during the approval are cleared a few seconds later (lib/refresh-tags.ts).
  await expect(async () => {
    await open(visitor, "/gallery");
    await expect(visitor.getByRole("button", { name: `View photo: ${caption}` })).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await visitor.getByRole("button", { name: `View photo: ${caption}` }).click();
  const large = visitor.getByRole("dialog").getByRole("img", { name: caption });
  await expect(large).toBeVisible();
  await expect.poll(() => large.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  page.on("dialog", (dialog) => void dialog.accept());
  await open(page, "/dashboard/share");
  await page.locator("li").filter({ hasText: caption }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText(caption)).toHaveCount(0);
  await expect(async () => {
    await open(visitor, "/gallery");
    await expect(visitor.getByText(caption)).toHaveCount(0, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
});

test("contact and team enquiries reach the admin panel", async ({ page, browser }) => {
  const tag = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await open(page, "/contact");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await field(page, "Your name").fill("Priya Rao");
  await field(page, "Email").fill("priya@example.com");
  await field(page, "Message").fill(`Where is my medal ${tag}?`);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("We’ll reply by email.", { exact: false })).toBeVisible();

  await open(page, "/teams");
  await field(page, "Company, school or club").fill(`Club ${tag}`);
  await field(page, "Your name").fill("Priya Rao");
  await field(page, "How many people?").fill("40");
  await field(page, "Email").fill("priya@example.com");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("We’ll email you about dates", { exact: false })).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await signedInRunner(admin, `admin${tag}@streion.test`);
  await open(admin, "/admin/messages");
  await expect(admin.getByText(`Where is my medal ${tag}?`)).toBeVisible();
  await expect(admin.getByText(`Priya Rao, Club ${tag}`)).toBeVisible();
});

test("no public page links to a missing page", async ({ page, isMobile }) => {
  test.skip(isMobile, "the same links");
  const seen = new Set(["/"]);
  const broken: string[] = [];
  for (const path of seen) {
    const response = await page.request.get(path);
    const html = await response.text();
    if (!response.ok() || html.includes("This page is off the map</h1>")) broken.push(path);
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      if (!/^\/(api|dashboard|admin|checkout|dev)\b/.test(href)) seen.add(href);
    }
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(25);
});

test("an unknown address says so, with the site around it", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page is off the map" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
});
