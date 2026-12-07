import { createClient, type MosaicSchema } from "@mosaickit/client";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { filterCondition } from "../src/list-query.ts";
import { formatMoney, moneyFormat, toMajorUnits, toMinorUnits } from "../src/money.ts";
import { MosaicPanel } from "../src/panel.tsx";
import { createMemoryRouter } from "../src/router.ts";
import { type ApiHandler, fakeApi, page } from "./api.ts";
import { field, schema } from "./fixtures.ts";

const price = field("price", "money", {
  nullable: true,
  filters: ["gte", "lte"],
  meta: { currency: "EUR", decimals: 2 },
});

const priced: MosaicSchema = {
  ...schema,
  resources: schema.resources.map((resource) =>
    resource.key === "posts" ? { ...resource, fields: [...resource.fields, price] } : resource,
  ),
};

const post = {
  id: 1,
  title: "Hello Mosaic",
  status: "published",
  views: 42,
  is_featured: true,
  published_at: null,
  author: { id: 7, name: "Ada Lovelace" },
  price: 12999,
  _abilities: { view: true, update: true, delete: true, restore: false, force_delete: true },
};

function setup(url: string, handler: ApiHandler, locale?: string) {
  const api = fakeApi(handler);
  const router = createMemoryRouter(url);
  const client = createClient({ baseUrl: "https://shop.test/api", fetch: api.fetch });
  render(
    <MosaicPanel
      client={client}
      router={router}
      schema={priced}
      basePath="/admin"
      {...(locale === undefined ? {} : { locale })}
    />,
  );
  return { api, router, user: userEvent.setup() };
}

describe("money", () => {
  it("reads the currency and decimal places from the field meta", () => {
    expect(moneyFormat(price)).toEqual({ currency: "EUR", decimals: 2 });
    expect(moneyFormat(field("total", "money"))).toEqual({ currency: "USD", decimals: 2 });
  });

  it("converts between minor and major units without float noise", () => {
    const eur = { currency: "EUR", decimals: 2 };
    expect(toMajorUnits(12999, eur)).toBe(129.99);
    expect(toMinorUnits(0.1 + 0.2, eur)).toBe(30);
    expect(toMinorUnits(19.99, eur)).toBe(1999);
    expect(toMinorUnits(1500, { currency: "JPY", decimals: 0 })).toBe(1500);
  });

  it("formats amounts for the locale", () => {
    expect(formatMoney(12999, { currency: "EUR", decimals: 2 }, "en-US")).toBe("€129.99");
    expect(formatMoney(12999, { currency: "EUR", decimals: 2 }, "pl-PL")).toMatch(/^129,99\s€$/);
    expect(formatMoney(1500, { currency: "JPY", decimals: 0 }, "en-US")).toBe("¥1,500");
  });

  it("sends range filters in minor units", () => {
    expect(filterCondition(price, { type: "range", min: 10, max: 20.5 })).toEqual({
      gte: 1000,
      lte: 2050,
    });
  });

  it("shows formatted amounts in the list", async () => {
    setup("/admin/posts", ({ url }) =>
      url.pathname === "/api/posts" ? { body: page([post]) } : undefined,
    );
    expect(await screen.findByText("€129.99")).toBeInTheDocument();
  });

  it("edits amounts in major units and saves minor units", async () => {
    const { api, router, user } = setup("/admin/posts/1/edit", ({ method, url }) => {
      if (method === "PATCH") {
        return { body: { data: { ...post, price: 4550 } } };
      }
      return url.pathname === "/api/posts/1" ? { body: { data: post } } : undefined;
    });

    const input = await screen.findByRole("spinbutton", { name: /Price/ });
    expect(input).toHaveValue("€129.99");

    await user.clear(input);
    await user.type(input, "45.5");
    await user.tab();
    expect(input).toHaveValue("€45.50");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(router.history.at(-1)).toBe("/admin/posts/1"));
    expect(api.find("PATCH", "/api/posts/1")[0]?.body).toEqual({ price: 4550 });
  });
});
