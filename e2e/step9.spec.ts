import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { buyRun, expectNoSidewaysScroll, field, istToday, latestMail, open, signedInRunner } from "./helpers";

/** Step 9: the admin panel. Locally, admin...@streion.test and reviewer...@streion.test have those roles. */
test.describe.configure({ timeout: 120_000 });

const ADMIN_PAGES = ["/admin", "/admin/proofs", "/admin/registrations", "/admin/shipments", "/admin/events", "/admin/events/new", "/admin/products", "/admin/promotions", "/admin/moderation", "/admin/users", "/admin/messages", "/admin/audit"];
const teamEmail = (role: "admin" | "reviewer") => `${role}${Date.now()}${Math.floor(Math.random() * 1e6)}@streion.test`;

async function sendProof(page: Page, link: string) {
  await open(page, "/dashboard/proof");
  await page.waitForURL(/\/dashboard\/proof\/.+/);
  await field(page, "Activity link").fill(link);
  await field(page, "Distance in km").fill("5");
  await field(page, "Date of the activity").fill(istToday());
  await page.getByRole("button", { name: "Submit proof" }).click();
  await expect(page.getByText("Sent.", { exact: false })).toBeVisible();
  return new URL(page.url()).pathname.split("/").pop()!;
}

test("runners get “not found”, and reviewers only see their two pages", async ({ page, browser }) => {
  await signedInRunner(page);
  for (const path of ["/admin", "/admin/products"]) {
    await page.goto(path);
    await expect(page.getByText("This page could not be found.")).toBeVisible();
  }
  expect((await page.request.get("/api/admin/notify")).status()).toBe(404);

  const reviewer = await (await browser.newContext()).newPage();
  await signedInRunner(reviewer, teamEmail("reviewer"));
  await reviewer.goto("/admin");
  await reviewer.waitForURL("**/admin/proofs");
  await expect(reviewer.getByText("Accepted apps")).toHaveCount(0);
  await reviewer.goto("/admin/users");
  await expect(reviewer.getByText("This page could not be found.")).toBeVisible();
});

test("from proof to delivery: reject, approve, pack, ship, deliver", async ({ page, browser, isMobile }) => {
  test.skip(isMobile, "the queue is shared: one run of this is enough");
  const runner = await signedInRunner(page);
  await buyRun(page, 5);
  const link = `https://www.strava.com/activities/${runner.mobile}`;
  // Other tests fill the same queue, so the reviewer opens this registration.
  const queue = `/admin/proofs?registration=${await sendProof(page, link)}`;

  const admin = await (await browser.newContext()).newPage();
  await signedInRunner(admin, teamEmail("admin"));
  await open(admin, queue);
  await admin.getByRole("button", { name: "Reject (R)" }).click();
  await expect(admin.getByText("Tell the runner why, so they can fix it.")).toBeVisible();
  await field(admin, "Reason (needed unless you approve)").fill("The activity is set to private.");
  await admin.getByRole("button", { name: "Reject (R)" }).click();
  await expect(admin.getByText(link)).toHaveCount(0);
  expect(await latestMail(page, runner.email)).toContain("The activity is set to private.");

  await sendProof(page, link); // a rejected link can be sent again
  await open(admin, queue);
  // The form streams in after the page: a key pressed before it hydrates is lost.
  await admin.waitForFunction(() => [...document.querySelectorAll("main form")].some((f) => f.textContent?.includes("Approve (A)") && Object.keys(f).some((k) => k.startsWith("__reactFiber"))));
  await admin.waitForTimeout(100); // effects run just after hydration
  await admin.keyboard.press("a");
  await expect(admin.getByText(link)).toHaveCount(0);
  expect(await latestMail(page, runner.email)).toContain("is approved. Well run.");
  await open(page, "/dashboard");
  await expect(page.getByText("1/8", { exact: true })).toBeVisible();

  // Every parcel belongs to "Aarav Sharma": the phone number tells them apart.
  const parcel = () => admin.locator("section").filter({ hasText: `+91${runner.mobile}` }).filter({ visible: true });
  await open(admin, "/admin/shipments");
  await parcel().getByRole("button", { name: "Mark as packed" }).click();
  await expect(parcel()).toHaveCount(0);
  await open(admin, "/admin/shipments?tab=ship");
  await parcel().getByLabel("Courier").fill("Delhivery");
  await parcel().getByLabel("Tracking number").fill("DL123456");
  await parcel().getByRole("button", { name: "Mark as shipped" }).click();
  await expect(parcel()).toHaveCount(0);
  expect(await latestMail(page, runner.email)).toContain("DL123456");
  await open(admin, "/admin/shipments?tab=transit");
  await parcel().getByRole("button", { name: "Delivered" }).click();
  await expect(parcel()).toHaveCount(0);
  await open(page, "/dashboard/runs");
  await expect(page.getByText("Delivered", { exact: true })).toBeVisible();

  // Step 10: documents belong to their runner, and a damaged medal gets a replacement.
  await open(page, "/dashboard/certificates");
  const documents = await Promise.all(["Certificate", "E-bib"].map((name) => page.getByRole("link", { name, exact: true }).filter({ visible: true }).getAttribute("href")));
  await open(page, "/dashboard/history");
  documents.push(await page.getByRole("link", { name: /^Receipt STR/ }).getAttribute("href"));
  const stranger = await (await browser.newContext()).newPage();
  await signedInRunner(stranger);
  for (const href of documents) {
    const pdf = await page.request.get(href!);
    expect((await pdf.body()).subarray(0, 5).toString(), href!).toBe("%PDF-");
    expect((await stranger.request.get(href!)).status(), href!).toBe(404);
  }
  await open(page, "/dashboard/shipments");
  await page.getByText("It arrived damaged").click();
  await field(page, "What’s wrong?").fill("The ribbon clip is broken.");
  const photo = await sharp({ create: { width: 80, height: 80, channels: 3, background: "#c8443b" } }).jpeg().toBuffer();
  await page.locator('input[type="file"]').setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: photo });
  await page.getByRole("button", { name: "Report the damage" }).click();
  await expect(page.getByText("We’re looking at your photo.", { exact: false })).toBeVisible();
  await open(admin, "/admin/shipments?tab=delivered");
  await expect(parcel().getByText("The ribbon clip is broken.")).toBeVisible();
  admin.on("dialog", (dialog) => void dialog.accept());
  await parcel().getByRole("button", { name: "Send a replacement" }).click();
  await expect(parcel().getByText("Replaced", { exact: true })).toBeVisible();
});

test("an admin creates an event with a price, and sees it in the log", async ({ page }) => {
  await signedInRunner(page, teamEmail("admin"));
  await expectNoSidewaysScroll(page, ADMIN_PAGES);

  const slug = `test-run-${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await open(page, "/admin/events/new");
  await field(page, "Title").fill("Test Lamp Run");
  await field(page, "Web address").fill("Not A Slug");
  await page.getByRole("button", { name: "Create event" }).click();
  await expect(page.getByText(/Use small letters, numbers and dashes/)).toBeVisible();
  await expect(field(page, "Title")).toHaveValue("Test Lamp Run"); // a failed save keeps what was typed
  await field(page, "Web address").fill(slug);
  await field(page, "Story").fill("A story that is long enough to be saved.");
  await field(page, "Distances in km").fill("5, 10");
  await field(page, "Registration opens").fill("2028-05-01");
  await field(page, "Registration closes").fill("2028-05-20");
  await field(page, "Run window starts").fill("2028-05-10");
  await field(page, "Run window ends").fill("2028-05-25");
  await page.getByRole("button", { name: "Create event" }).click();
  await page.waitForURL(/\/admin\/events\/[0-9a-f-]{36}$/);

  // Not published: the public can't see it.
  await page.goto(`/events/${slug}`);
  await expect(page.getByText("This page could not be found.").or(page.getByRole("heading", { name: /find/i })).first()).toBeVisible();
  await open(page, "/admin/audit");
  await expect(page.getByText("event created").first()).toBeVisible();
});
