import { expect, test } from "@playwright/test";
import { signIn } from "./helpers.ts";

test("switches the panel and the sign-in page to Polish", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "Polski" }).click();

  await expect(page.getByRole("heading", { name: "Logowanie" })).toBeVisible();
  await page.getByLabel("E-mail").fill("admin@example.com");
  await page.getByLabel(/^Hasło/).fill("wrong-password");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByText("Nieprawidłowy e-mail lub hasło.")).toBeVisible();

  await page.getByLabel(/^Hasło/).fill("password");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pulpit" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Menu główne" })
    .getByRole("link", { name: "Użytkownicy" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Użytkownicy" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /Imię i nazwisko/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dodaj", exact: true })).toBeVisible();

  await page.getByRole("combobox", { name: "Język" }).click();
  await page.getByRole("option", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
});

test("keeps English as the default language and remembers the dark theme", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.locator("style[data-mosaic-theme]")).toHaveCount(1);

  await page.getByRole("combobox", { name: "Theme" }).click();
  await page.getByRole("option", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("combobox", { name: "Theme" })).toHaveText(/Dark/);
});
