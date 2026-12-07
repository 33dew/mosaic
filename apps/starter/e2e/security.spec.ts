import { expect, type Page, test } from "@playwright/test";
import { signIn, totp } from "./helpers.ts";

async function confirmPassword(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "Confirm your password" });
  await dialog.getByLabel(/^Current password/).fill("password");
  await dialog.getByRole("button", { name: "Confirm" }).click();
}

test("turns on two-factor authentication and signs in with a recovery code", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Admin" }).click();
  await expect(page).toHaveURL(/\/admin\/-\/account$/);
  await expect(page.getByRole("heading", { level: 1, name: "Account" })).toBeVisible();

  await page.getByRole("button", { name: "Turn on" }).click();
  await confirmPassword(page);
  const secret = (await page.locator(".mosaic-two-factor-setup code").textContent()) ?? "";
  await expect(page.getByRole("img", { name: "QR code for the authenticator app" })).toBeVisible();
  await page.keyboard.type(totp(secret));

  const codes = page.getByRole("list", { name: "Recovery codes" });
  await expect(codes.getByRole("listitem")).toHaveCount(8);
  const recovery = (await codes.getByRole("listitem").first().textContent()) ?? "";
  await expect(page.getByText("On", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Two-factor authentication" })).toBeVisible();
  await page.getByRole("button", { name: "Use a recovery code" }).click();
  await page.getByLabel("Recovery code").fill(recovery);
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/-/account");
  await page.getByRole("button", { name: "Turn off" }).click();
  await confirmPassword(page);
  await expect(page.getByText("Off", { exact: true })).toBeVisible();
});

test("shows an error for wrong credentials and opens the reset form", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel(/^Password/).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("These credentials do not match our records.")).toBeVisible();

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("reset link");
});
