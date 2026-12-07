import { expect, test } from "@playwright/test";
import { signIn } from "./helpers.ts";

test("creates, edits and deletes a user", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await page.goto("/admin/users");
  await page.getByRole("link", { name: "New user" }).click();
  await expect(page).toHaveURL(/\/admin\/users\/new$/);

  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/field is required/).first()).toBeVisible();

  await page.getByRole("textbox", { name: "Name" }).fill("Grace Hopper");
  await page.getByRole("textbox", { name: "Email" }).fill("grace@example.com");
  await page.getByLabel(/^Password/).fill("secret-password");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Grace Hopper" })).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Grace Brewster Hopper");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Grace Brewster Hopper" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await expect(page.getByRole("link", { name: "Grace Brewster Hopper" })).toHaveCount(0);
});
