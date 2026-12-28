import { expect, test, type Page } from "@playwright/test";

/** Load a page and wait until React has hydrated (see step3.spec.ts). */
async function open(page: Page, path: string) {
  const response = await page.goto(path);
  await page.waitForLoadState("networkidle");
  return response;
}

/** Visible text of the page without the Register section (and without scripts). */
const textOutsideRegister = (page: Page) =>
  page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("#register, script, style, template").forEach((el) => el.remove());
    return copy.textContent ?? "";
  });

// One page per state. West is held open around today for the tests (db/local.ts).
const PAGES: [string, string, RegExp][] = [
  ["west", "From the White Rann to the Gateway", /#register|#notify|status=ongoing/],
  ["monsoon-miles-2027", "Monsoon Miles", /#register|#notify|status=ongoing/],
  ["diwali-lights-run-2026", "Diwali Lights Run 2026", /status=ongoing/],
  ["freedom-run-2026", "Freedom Run 2026", /status=ongoing/],
];

for (const [slug, title, action] of PAGES) {
  test(`/events/${slug} renders, fits the screen and keeps prices in Register`, async ({ page }) => {
    await open(page, `/events/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(await textOutsideRegister(page)).not.toContain("₹");
    await expect(page.locator("main a[href*='#'], main a[href*='status=ongoing']").first()).toHaveAttribute("href", action);
  });
}

test("choosing a distance and a t-shirt updates the total and the checkout link", async ({ page }) => {
  await open(page, "/events/west");
  const register = page.locator("#register");
  const button = register.getByRole("link", { name: /^Register for/ });
  await expect(button).toHaveText("Register for ₹599");

  await register.getByRole("radio", { name: /^21 km/ }).check({ force: true });
  await register.getByRole("radio", { name: "Walk", exact: true }).check({ force: true });
  await register.getByRole("checkbox", { name: /Add a Konkan and Sahyadri t-shirt/ }).check();
  await expect(button).toHaveText("Register for ₹998");
  await expect(button).toHaveAttribute("href", "/checkout/west?distance=21&activity=walk&tshirt=1");
  await expect(register).toContainText("no returns or refunds");
});

test("the route names its stops but never sends the postcard stories", async ({ page }) => {
  const html = (await (await open(page, "/events/west"))?.text()) ?? "";
  await expect(page.locator("#route li")).toHaveCount(6);
  await expect(page.locator("#route")).toContainText("Gir forest");
  expect(html).toContain("Gir forest");
  expect(html).not.toContain("Asiatic lions");
});

test("the medal gallery switches views", async ({ page }) => {
  await open(page, "/events/west");
  const views = page.getByRole("list", { name: "Medal views" });
  await views.getByRole("button", { name: "On the board" }).click();
  await expect(page.getByRole("img", { name: /board with 1 of 8 medals: Konkan and Sahyadri/ })).toBeVisible();
  await expect(views.getByRole("button", { name: "On the board" })).toHaveAttribute("aria-pressed", "true");
});

test("an upcoming event takes a reminder and shows no price at all", async ({ page }) => {
  await open(page, "/events/monsoon-miles-2027#notify");
  await expect(page.locator("body")).not.toContainText("₹");
  const form = page.locator("#notify");
  await form.getByRole("textbox", { name: "Your email address" }).fill("nope");
  await form.getByRole("button", { name: "Email me when it opens" }).click();
  await expect(form.getByRole("status")).toContainText("Enter an email address");
  await form.getByRole("textbox", { name: "Your email address" }).fill("runner@example.com");
  await form.getByRole("button", { name: "Email me when it opens" }).click();
  await expect(form.getByRole("status")).toContainText("the day it opens");
});

test("an exclusive run that ended will not return, and an unknown event is not found", async ({ page }) => {
  await open(page, "/events/freedom-run-2026");
  await expect(page.getByRole("heading", { level: 2, name: "Will not return" })).toBeVisible();
  await open(page, "/events/no-such-run");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});
