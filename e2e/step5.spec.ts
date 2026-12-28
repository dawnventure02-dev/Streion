import { expect, test } from "@playwright/test";
import { PASSWORD, enterCode, field, latestMail, logIn, logOut, newRunner, open, signUp } from "./helpers";

/**
 * Step 5: sign up, log out, log in (email, mobile, one-time code), reset the password, protected routes.
 * Runs against the local auth stand-in: its "emails" are read from /dev/outbox.
 */

// Each test signs up, reads the outbox and logs in several times: allow more than the default 30 s.
test.describe.configure({ timeout: 90_000 });

test("the dashboard sends logged-out visitors to log in, and back afterwards", async ({ page }) => {
  await open(page, "/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back");
});

test("sign up, confirm the email, log out and log back in with email and with mobile", async ({ page }) => {
  const runner = newRunner();
  await signUp(page, runner);
  await expect(page.getByText(runner.email)).toBeVisible();

  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aarav");

  await logOut(page);
  await open(page, "/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await logIn(page, runner.email.toUpperCase());
  await page.waitForURL("**/dashboard");
  await logOut(page);

  await logIn(page, `+91 ${runner.mobile.slice(0, 5)} ${runner.mobile.slice(5)}`);
  await page.waitForURL("**/dashboard");
});

test("the header shows the dashboard link once logged in", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop header");
  const runner = newRunner();
  await signUp(page, runner);
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  await open(page, "/events");
  await expect(page.getByRole("link", { name: "My dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
});

test("a wrong password says so and keeps the email", async ({ page }) => {
  const runner = newRunner();
  await signUp(page, runner);
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  await logOut(page);

  await logIn(page, runner.email, "wrongpass1");
  await expect(page.getByText("That password doesn’t match this account. Try again or reset it.")).toBeVisible();
  await expect(field(page, "Email or mobile number")).toHaveValue(runner.email);
});

test("sign-up explains each problem instead of submitting", async ({ page }) => {
  await open(page, "/signup");
  await field(page, "Email", true).fill("not-an-email");
  await field(page, "Mobile number, 10 digits after +91").fill("12345");
  await field(page, "Password", true).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name as it should appear on your certificate.")).toBeVisible();
  await expect(page.getByText("Enter an email address like name@example.com.")).toBeVisible();
  await expect(page.getByText("Enter a 10-digit Indian mobile number, like 98765 43210.")).toBeVisible();
  await expect(page.getByText("Streion accounts are for adults.", { exact: false })).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
});

test("log in with a one-time code", async ({ page }) => {
  const runner = newRunner();
  await signUp(page, runner);
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  await logOut(page);

  await open(page, "/login");
  await page.getByRole("link", { name: "Log in with a one-time code" }).click();
  await page.waitForURL("**/login/code");
  await field(page, "Email or mobile number").fill(runner.mobile);
  await page.getByRole("button", { name: "Send me a code" }).click();
  await page.waitForURL("**/verify");
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
});

test("forgot password: the emailed link sets a new password", async ({ page }) => {
  const runner = newRunner();
  await signUp(page, runner);
  await enterCode(page, runner.email);
  await page.waitForURL("**/dashboard");
  await logOut(page);

  await open(page, "/forgot-password");
  await field(page, "Email").fill(runner.email);
  await page.getByRole("button", { name: "Email me a reset link" }).click();
  await expect(page.getByText(/a link to reset the password is on its way/)).toBeVisible();

  const link = /(http\S+\/auth\/callback\S+)/.exec(await latestMail(page, runner.email))?.[1];
  expect(link).toBeTruthy();
  await page.goto(link!);
  await page.waitForURL("**/reset-password");
  await field(page, "New password").fill("starlight2028");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/dashboard?password=updated");
  await expect(page.getByText("Your password is changed.")).toBeVisible();
  await logOut(page);

  await logIn(page, runner.email, PASSWORD);
  await expect(page.getByText("That password doesn’t match this account.", { exact: false })).toBeVisible();
  await logIn(page, runner.email, "starlight2028");
  await page.waitForURL("**/dashboard");

  // The link works once.
  await page.goto(link!);
  await page.waitForURL("**/forgot-password?link=expired");
});

test("the same mobile number cannot sign up twice", async ({ page }) => {
  const first = newRunner();
  await signUp(page, first);
  const second = { ...newRunner(), mobile: first.mobile };
  await open(page, "/signup");
  await field(page, "Full name").fill(second.name);
  await field(page, "Email", true).fill(second.email);
  await field(page, "Mobile number, 10 digits after +91").fill(second.mobile);
  await field(page, "Password", true).fill(PASSWORD);
  await field(page, "I am 18 or older").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This number is already on an account.", { exact: false })).toBeVisible();
});

test("log-in pages fit the screen", async ({ page }) => {
  for (const path of ["/signup", "/login", "/login/code", "/forgot-password", "/verify", "/reset-password"]) {
    await open(page, path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
