import { expect, test } from "@playwright/test";

const SECTIONS = [
  "Colour",
  "Typography",
  "Buttons",
  "Chips and badges",
  "Form fields",
  "Icons",
  "Medals",
  "Spacing and radius",
  "Header and footer",
];

for (const path of ["/", "/styleguide"]) {
  test(`${path} has no sideways scroll`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("the styleguide shows every design-system section", async ({ page }) => {
  await page.goto("/styleguide");
  await expect(page.getByRole("heading", { level: 1, name: "Web design system" })).toBeVisible();
  for (const name of SECTIONS) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
});

test("all sixteen medal images load", async ({ page }) => {
  await page.goto("/styleguide");
  const medals = page.getByRole("img", { name: /medal, (front|back)$/ });
  await expect(medals).toHaveCount(16);
  for (const medal of await medals.all()) {
    await medal.scrollIntoViewIfNeeded();
    await expect.poll(() => medal.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
});

test("status chips switch and return to All events", async ({ page }) => {
  await page.goto("/styleguide");
  const group = page.getByRole("group", { name: "Event status" });
  const all = group.getByRole("button", { name: "All events" });
  const upcoming = group.getByRole("button", { name: "Upcoming" });

  await upcoming.click();
  await expect(upcoming).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveAttribute("aria-pressed", "false");

  await upcoming.click();
  await expect(all).toHaveAttribute("aria-pressed", "true");
});

test("no price appears on the public pages built so far", async ({ page }) => {
  for (const path of ["/", "/styleguide"]) {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText("₹");
  }
});

test.describe("header", () => {
  test("desktop shows the main nav and the actions", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const label of ["Events", "The Collection", "How it works", "Gallery", "Reviews", "FAQ"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Join a run" }).first()).toBeVisible();
  });

  test("mobile opens and closes the menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator("#mobile-menu");
    await expect(menu.getByRole("link", { name: "The Collection" })).toBeVisible();
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(menu).toHaveCount(0);
  });
});
