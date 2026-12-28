import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { buyRun, field, newRunner, open, signedInRunner } from "./helpers";

/** Step 12: security headers, limits, search and sharing, accessibility. */
test.describe.configure({ timeout: 120_000 });

/** WCAG 2.2 A and AA rules. The message lists each problem with the element it is on. */
async function expectAccessible(page: Page, path: string) {
  await open(page, path);
  // Check the finished page: React marks each part still streaming in with a <!--$?--> or <!--$~--> comment.
  await page.waitForFunction(() => {
    const comments = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
    while (comments.nextNode()) if (["$?", "$~"].includes(comments.currentNode.nodeValue ?? "")) return false;
    return true;
  });
  const { violations, passes } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(passes.map((p) => p.id), `${path} was really checked`).toContain("color-contrast");
  expect.soft(violations.map((v) => `${path}: ${v.id} at ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} (${n.any[0]?.message ?? ""})`).join(" | ")}`), path).toEqual([]);
}

test("public pages pass the accessibility rules", async ({ page }) => {
  const paths = ["/", "/events", "/events/west", "/collection", "/passes", "/how-it-works", "/gallery", "/reviews", "/stories", "/stories/the-mumbai-local", "/faq", "/teams", "/about", "/contact", "/terms", "/signup", "/login", "/no-such-page"];
  for (const path of paths) await expectAccessible(page, path);
});

test("dashboard, checkout and admin pass the accessibility rules", async ({ page, browser }) => {
  await signedInRunner(page);
  await expectAccessible(page, "/checkout/west?distance=5&activity=run");
  await buyRun(page, 5);
  for (const path of ["/dashboard", "/dashboard/runs", "/dashboard/proof", "/dashboard/postcards", "/dashboard/shipments", "/dashboard/certificates", "/dashboard/share", "/dashboard/history", "/dashboard/profile"]) await expectAccessible(page, path);
  const admin = await (await browser.newContext()).newPage();
  await signedInRunner(admin, `admin${Date.now()}${Math.floor(Math.random() * 1000)}@streion.test`);
  for (const path of ["/admin", "/admin/proofs", "/admin/registrations", "/admin/shipments", "/admin/events", "/admin/events/new", "/admin/products", "/admin/promotions", "/admin/moderation", "/admin/users", "/admin/messages", "/admin/audit"]) await expectAccessible(admin, path);
});

test("security headers, sitemap, robots and share pictures", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (m) => m.text().includes("Content Security Policy") && blocked.push(m.text()));
  const home = await page.goto("/");
  const headers = home!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
  await open(page, "/events/west");
  expect(blocked).toEqual([]);
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(/\/events\/west$/);

  expect(await (await page.request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/events/west</loc>");
  expect(sitemap).not.toContain("holi");
  const picture = new URL((await page.locator('meta[property="og:image"]').first().getAttribute("content"))!);
  const response = await page.request.get(picture.pathname + picture.search);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("log-in stops after ten wrong passwords", async ({ page }) => {
  const { email } = newRunner();
  await open(page, "/login");
  for (let i = 0; i < 11; i++) {
    await field(page, "Email or mobile number").fill(email);
    await field(page, "Password", true).fill(`wrong-password-${i}`);
    const answer = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await (await answer).finished();
    await expect(page.getByRole("button", { name: "Log in", exact: true })).toBeEnabled();
  }
  await expect(page.getByText("Too many tries.", { exact: false })).toBeVisible();
});
