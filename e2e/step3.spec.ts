import { expect, test, type Page } from "@playwright/test";

/**
 * Load a page and wait until the network is quiet, i.e. React has hydrated. Typing into a
 * controlled input before hydration is undone when React takes over.
 */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

const PUBLIC_PAGES: [string, string][] = [
  ["/", "Run where you are. Collect all of India."],
  ["/events", "Pick a region. Run it anywhere."],
  ["/collection", "Eight pieces. One board. All of India."],
  ["/faq", "Questions, answered"],
  ["/terms", "Terms and conditions"],
  ["/privacy", "Privacy policy"],
  ["/shipping-policy", "Shipping policy"],
  ["/how-it-works", "From your front door to a medal"],
  ["/stories", "What the medals are about"],
  ["/stories/the-mumbai-local", "The train that slides on your medal"],
  ["/teams", "Run it together"],
  ["/about", "A run is a good way to meet a place"],
  ["/contact", "Contact us"],
  ["/gallery", "Medals, finish lines and mornings"],
  ["/reviews", "What finishers say"],
];

for (const [path, heading] of PUBLIC_PAGES) {
  test(`${path} renders, fits the screen and shows no price`, async ({ page }) => {
    await open(page, path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.locator("body")).not.toContainText("₹");
    await expect(page.locator("body")).not.toContainText(/\bRs\.?\s?\d/);
  });
}

test.describe("home", () => {
  test("the sample board shows two medals and the countdown starts ticking", async ({ page }) => {
    await open(page, "/");
    await expect(page.getByRole("img", { name: /board with 2 of 8 medals: Himalayas, Konkan and Sahyadri/ })).toBeVisible();
    await expect(page.getByText("2 of 8 collected").first()).toBeVisible();
    const days = page.locator("dl[aria-live] dd").first();
    await expect(days).not.toHaveText("–");
  });

  test("the notify form checks the email and confirms", async ({ page }) => {
    await open(page, "/");
    const email = page.getByRole("textbox", { name: "Your email address" });
    await email.fill("not-an-email");
    await page.getByRole("button", { name: "Notify me" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Enter an email address" })).toBeVisible();
    await email.fill("runner@example.com");
    await page.getByRole("button", { name: "Notify me" }).click();
    await expect(page.getByRole("status").filter({ hasText: "We’ll email you once" })).toBeVisible();
  });
});

test.describe("events", () => {
  test("status chips filter the groups", async ({ page }) => {
    await open(page, "/events");
    await page.getByRole("group", { name: "Event status" }).getByRole("button", { name: /^Upcoming/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Upcoming" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Ongoing" })).toHaveCount(0);
    const statuses = await page.locator("article[data-status]").evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLElement).dataset.status))]);
    expect(statuses).toEqual(["upcoming"]);
  });

  test("search finds a region by its dish", async ({ page }) => {
    await open(page, "/events");
    await page.getByRole("searchbox", { name: "Search events" }).fill("dosa");
    await expect(page.locator("article h3")).toHaveText(["Temple towers and backwaters"]);
  });

  test("a ?status= link opens with that filter on", async ({ page }) => {
    await open(page, "/events?status=exclusive");
    await expect(page.getByRole("group", { name: "Event status" }).getByRole("button", { name: /^Exclusive/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("article h3")).toHaveText(["Freedom Run 2026"]);
  });
});

test("faq search narrows the questions and opens the answers", async ({ page }) => {
  await open(page, "/faq");
  await page.getByRole("searchbox", { name: "Search questions" }).fill("treadmill");
  await expect(page.getByRole("status")).toHaveText(/question/);
  await expect(page.getByText("Running, walking, jogging and treadmill sessions all count.")).toBeVisible();
});

test("terms highlight the no returns, no refunds rule", async ({ page }) => {
  await open(page, "/terms#refunds");
  const block = page.locator("#refunds");
  await expect(block.getByRole("heading", { name: "No returns, no refunds" })).toBeVisible();
  await expect(block).toContainText("All registrations are final.");
});
