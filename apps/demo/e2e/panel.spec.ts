import { expect, test } from "@playwright/test";
import { signIn } from "./helpers.ts";

test.describe("admin panel (Inertia)", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  });

  test("navigates between resources from the sidebar", async ({ page }) => {
    const navigation = page.getByRole("navigation", { name: "Main" });
    await navigation.getByRole("link", { name: "Products" }).click();

    await expect(page).toHaveURL(/\/admin\/products$/);
    await expect(page.getByRole("heading", { level: 1, name: "Products" })).toBeVisible();
    await expect(
      page.getByRole("grid", { name: "Products" }).getByRole("row").nth(1),
    ).toBeVisible();
  });

  test("shows dashboard metrics from the shop", async ({ page }) => {
    const metrics = page.getByRole("region", { name: "Metrics" });

    await expect(metrics.getByText("Revenue")).toBeVisible();
    await expect(metrics.locator('[data-metric="orders.revenue"]')).toContainText("€");
    await expect(metrics.getByText("Orders by status")).toBeVisible();

    const reloaded = page.waitForRequest((request) =>
      request.url().includes("/api/orders/metrics/revenue?range=365"),
    );
    await metrics.getByRole("combobox", { name: "Period: Revenue" }).click();
    await page.getByRole("option", { name: "Last 365 days" }).click();
    await reloaded;
  });

  test("finds records and resources with the command palette", async ({ page }) => {
    await page.goto("/admin/products");
    const name =
      (await page
        .getByRole("grid", { name: "Products" })
        .getByRole("row")
        .nth(1)
        .getByRole("link")
        .first()
        .textContent()) ?? "";

    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox").fill(name);
    await dialog.getByRole("option").filter({ hasText: name }).first().click();
    await expect(page).toHaveURL(/\/admin\/products\/\d+$/);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

    await page.getByRole("button", { name: /Search/ }).click();
    await dialog.getByRole("combobox").fill("Categ");
    await dialog.getByRole("option", { name: "Categories" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Categories" })).toBeVisible();
  });

  test("searches, sorts and pages through the list on the server", async ({ page }) => {
    await page.goto("/admin/products");
    const grid = page.getByRole("grid", { name: "Products" });
    await expect(grid.getByRole("row").nth(1)).toBeVisible();

    const sorted = page.waitForRequest((request) => request.url().includes("sort=price"));
    await grid.getByRole("columnheader", { name: "Price" }).click();
    await sorted;

    const searched = page.waitForRequest((request) => request.url().includes("search="));
    await page.getByRole("searchbox").fill("zzzz-no-such-product");
    await searched;
    await expect(grid.getByText("No rows match these filters")).toBeVisible();
  });

  test("creates, edits and deletes a category", async ({ page }) => {
    await page.goto("/admin/categories");
    await page.getByRole("link", { name: "New category" }).click();
    await expect(page).toHaveURL(/\/admin\/categories\/new$/);

    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/field is required/).first()).toBeVisible();

    await page.getByRole("textbox", { name: "Name" }).fill("E2E Gadgets");
    await page.getByRole("textbox", { name: "Slug" }).fill("e2e-gadgets");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "E2E Gadgets" })).toBeVisible();

    await page.getByRole("link", { name: "Edit" }).click();
    const name = page.getByRole("textbox", { name: "Name" });
    await name.fill("E2E Gizmos");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "E2E Gizmos" })).toBeVisible();

    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);
  });

  test("attaches and detaches tags on a product", async ({ page }) => {
    await page.goto("/admin/products/1");
    const tags = page.getByRole("region", { name: "Tags" });
    await tags.getByRole("button", { name: "Attach" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox").click();
    await page.getByRole("option").first().click();
    await page.keyboard.press("Escape");
    await dialog.getByRole("button", { name: "Attach" }).click();
    await expect(page.getByText(/\d+ attached/).first()).toBeVisible();
    await expect(dialog).toBeHidden();

    const grid = tags.getByRole("grid", { name: "Tags" });
    await expect(grid.getByRole("row").nth(1)).toBeVisible();
    await grid.getByRole("checkbox").nth(1).check();
    await tags.getByRole("button", { name: "Detach" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Detach" }).click();
    await expect(page.getByText(/1 detached/).first()).toBeVisible();
  });

  test("runs a bulk action on the selected rows", async ({ page }) => {
    await page.goto("/admin/products");
    const grid = page.getByRole("grid", { name: "Products" });
    await grid.getByRole("checkbox").nth(1).check();
    await page.getByRole("button", { name: "Publish products" }).click();

    await expect(page.getByText(/published/i).first()).toBeVisible();
  });

  test("runs an action with fields and a confirmation", async ({ page }) => {
    const response = await page.request.get("/api/orders?filter[status]=pending&page[size]=1", {
      headers: { Accept: "application/json", Referer: page.url() },
    });
    const body = (await response.json()) as { data: { id: number }[] };
    const order = body.data[0];
    expect(order).toBeDefined();

    await page.goto(`/admin/orders/${order?.id}`);
    await page.getByRole("button", { name: "Cancel order" }).click();
    const dialog = page.getByRole("dialog", { name: "Cancel order" });
    await expect(
      dialog.getByText("Cancel this order? The customer will not be charged."),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Run" }).click();
    await expect(dialog.getByText(/reason field is required/)).toBeVisible();

    await dialog.getByRole("textbox", { name: "Reason" }).fill("Customer changed their mind");
    await dialog.getByRole("button", { name: "Run" }).click();
    await expect(page.getByText("The order has been cancelled.").first()).toBeVisible();
  });
});

test.describe("admin panel (SPA)", () => {
  test("renders the same panel with the browser router and the fetched schema", async ({
    page,
  }) => {
    await signIn(page, "/spa");
    await expect(page).toHaveURL(/\/spa$/);
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Customers" })
      .click();
    await expect(page).toHaveURL(/\/spa\/customers$/);
    await expect(
      page.getByRole("grid", { name: "Customers" }).getByRole("row").nth(1),
    ).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/spa$/);
  });
});
