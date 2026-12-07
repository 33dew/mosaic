import { createClient } from "@mosaickit/client";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MosaicPanel } from "../src/panel.tsx";
import { createMemoryRouter } from "../src/router.ts";
import { type ApiHandler, fakeApi, page } from "./api.ts";
import { schema } from "./fixtures.ts";

const all = { view: true, update: true, delete: true, restore: false, force_delete: true };
const readOnly = { view: true, update: false, delete: false, restore: false, force_delete: false };

const post = {
  id: 1,
  title: "Hello Mosaic",
  status: "published",
  views: 42,
  is_featured: true,
  published_at: "2026-05-01T10:30:00Z",
  author: { id: 7, name: "Ada Lovelace" },
  _abilities: all,
};

function setup(url: string, handler: ApiHandler, locale?: string) {
  const api = fakeApi(handler);
  const router = createMemoryRouter(url);
  const client = createClient({ baseUrl: "https://shop.test/api", fetch: api.fetch });
  const user = userEvent.setup();
  render(
    <MosaicPanel
      client={client}
      router={router}
      schema={schema}
      basePath="/admin"
      title="Shop"
      {...(locale === undefined ? {} : { locale })}
    />,
  );
  return { api, router, user };
}

describe("MosaicPanel", () => {
  it("lists resources in the sidebar and opens the dashboard", async () => {
    setup("/admin", () => undefined);

    const navigation = screen.getByRole("navigation", { name: "Main" });
    expect(within(navigation).getByRole("link", { name: "Posts" })).toHaveAttribute(
      "href",
      "/admin/posts",
    );
    expect(within(navigation).getByRole("link", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Theme" })).toBeInTheDocument();
  });

  it("shows dashboard metrics and reloads them for another range", async () => {
    const { api, user } = setup("/admin", ({ url }) => {
      if (url.pathname === "/api/posts/metrics/total-views") {
        const range = Number(url.searchParams.get("range"));
        return {
          body: {
            data: { type: "value", range, value: range === 30 ? 1200 : 150, previous: 100 },
          },
        };
      }
      if (url.pathname === "/api/posts/metrics/posts-by-status") {
        return {
          body: {
            data: {
              type: "partition",
              range: null,
              items: [
                { key: "published", label: "Published", value: 3 },
                { key: "draft", label: "Draft", value: 1 },
              ],
            },
          },
        };
      }
      return undefined;
    });

    const views = await screen.findByText("150");
    expect(views).toBeInTheDocument();
    expect(screen.getByText("+50%")).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.queryByText("Posts per day")).not.toBeInTheDocument();
    expect(api.find("GET", "/api/posts/metrics/total-views")[0]?.url.search).toBe("?range=7");

    await user.click(screen.getByRole("combobox", { name: "Period: Total views" }));
    await user.click(await screen.findByRole("option", { name: "Last 30 days" }));

    expect(await screen.findByText("1,200")).toBeInTheDocument();
    expect(api.find("GET", "/api/posts/metrics/total-views").at(-1)?.url.search).toBe("?range=30");
  });

  it("shows every metric of a resource above its list", async () => {
    setup("/admin/posts", ({ url }) => {
      if (url.pathname === "/api/posts/metrics/posts-per-day") {
        return {
          body: {
            data: {
              type: "trend",
              range: 7,
              value: 5,
              series: [
                { date: "2026-12-06", value: 2 },
                { date: "2026-12-07", value: 3 },
              ],
            },
          },
        };
      }
      return url.pathname === "/api/posts" ? { body: page([post]) } : undefined;
    });

    const metrics = await screen.findByRole("region", { name: "Metrics" });
    expect(within(metrics).getByText("Posts per day")).toBeInTheDocument();
    expect(await within(metrics).findByText("5")).toBeInTheDocument();
    expect(within(metrics).getByText("2026-12-06")).toBeInTheDocument();
    expect(within(metrics).getByText("Total views")).toBeInTheDocument();
  });

  it("searches records from the command palette and opens them", async () => {
    const { api, router, user } = setup("/admin", ({ url }) =>
      url.pathname === "/api/mosaic/search"
        ? { body: { data: [{ resource: "posts", id: 1, title: "Hello Mosaic" }] } }
        : undefined,
    );

    await user.click(screen.getByRole("button", { name: /Search/ }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("combobox"), "hello");

    const result = await within(dialog).findByRole("option", { name: /Hello Mosaic/ });
    expect(api.find("GET", "/api/mosaic/search").map((request) => request.url.search)).toEqual([
      "?search=hello",
    ]);
    await user.click(result);

    await waitFor(() => expect(router.history.at(-1)).toBe("/admin/posts/1"));
  });

  it("filters resource shortcuts in the command palette and debounces the search", async () => {
    const { api, user } = setup("/admin", () => undefined);

    await user.keyboard("{Control>}k{/Control}");
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("combobox"), "us");

    expect(await within(dialog).findByRole("option", { name: /Users/ })).toBeInTheDocument();
    expect(within(dialog).queryByRole("option", { name: /Posts/ })).not.toBeInTheDocument();
    await waitFor(() => expect(api.find("GET", "/api/mosaic/search")).toHaveLength(1));
  });

  it("loads the list with includes, abilities and the default page size", async () => {
    const { api } = setup("/admin/posts", ({ url }) =>
      url.pathname === "/api/posts" ? { body: page([post]) } : undefined,
    );

    expect(await screen.findByRole("link", { name: "Hello Mosaic" })).toHaveAttribute(
      "href",
      "/admin/posts/1",
    );
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New post" })).toHaveAttribute(
      "href",
      "/admin/posts/new",
    );
    expect(screen.getByRole("link", { name: "Export CSV" })).toHaveAttribute(
      "href",
      "https://shop.test/api/posts/export.csv",
    );

    const [request] = api.find("GET", "/api/posts");
    expect(request?.url.searchParams.get("include")).toBe("author");
    expect(request?.url.searchParams.get("abilities")).toBe("1");
    expect(request?.url.searchParams.get("page[size]")).toBe("25");
  });

  it("speaks Polish with the pl locale, including the data grid and number formats", async () => {
    setup(
      "/admin/posts",
      ({ url }) =>
        url.pathname === "/api/posts" ? { body: page([{ ...post, views: 12500 }]) } : undefined,
      "pl-PL",
    );

    expect(await screen.findByRole("link", { name: "Hello Mosaic" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Menu główne" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dodaj: post" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Eksportuj CSV" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Kolumny/ })).toBeInTheDocument();
    expect(screen.getByText(/^12\s500$/)).toBeInTheDocument();
  });

  it("sends search and sort to the api", async () => {
    const { api, user } = setup("/admin/posts", ({ url }) =>
      url.pathname === "/api/posts" ? { body: page([post]) } : undefined,
    );
    await screen.findByRole("link", { name: "Hello Mosaic" });

    await user.type(screen.getByRole("searchbox"), "mosaic");
    await waitFor(() =>
      expect(
        api
          .find("GET", "/api/posts")
          .some((request) => request.url.searchParams.get("search") === "mosaic"),
      ).toBe(true),
    );

    await user.click(screen.getByRole("columnheader", { name: "Views" }));
    await waitFor(() =>
      expect(api.find("GET", "/api/posts").at(-1)?.url.searchParams.get("sort")).toBe("views"),
    );
  });

  it("shows record details with actions allowed by its abilities", async () => {
    setup("/admin/posts/1", ({ url }) => {
      if (url.pathname === "/api/posts/1") {
        return { body: { data: { ...post, _abilities: readOnly } } };
      }
      if (url.pathname === "/api/posts/1/tags") {
        return { body: page([{ id: 3, name: "PHP", pivot: { position: 2 } }]) };
      }
      return undefined;
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Hello Mosaic" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Attach" })).not.toBeInTheDocument();
    expect(await screen.findByText("PHP")).toBeInTheDocument();
  });

  it("deletes a record after confirmation and goes back to the list", async () => {
    const { api, router, user } = setup("/admin/posts/1", ({ method, url }) => {
      if (method === "DELETE" && url.pathname === "/api/posts/1") {
        return { status: 204 };
      }
      if (url.pathname === "/api/posts/1") {
        return { body: { data: post } };
      }
      return url.pathname.startsWith("/api/posts") ? { body: page([]) } : undefined;
    });

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(router.history.at(-1)).toBe("/admin/posts"));
    expect(api.find("DELETE", "/api/posts/1")).toHaveLength(1);
  });

  it("creates a record and shows 422 errors next to the fields", async () => {
    let attempts = 0;
    const { api, router, user } = setup("/admin/posts/new", ({ method, url }) => {
      if (method === "POST" && url.pathname === "/api/posts") {
        attempts += 1;
        return attempts === 1
          ? {
              status: 422,
              body: { message: "Invalid", errors: { title: ["The title field is required."] } },
            }
          : { status: 201, body: { data: { ...post, id: 5 } } };
      }
      if (url.pathname === "/api/posts/5") {
        return { body: { data: { ...post, id: 5 } } };
      }
      return url.pathname.startsWith("/api/") ? { body: page([]) } : undefined;
    });

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The title field is required.")).toBeInTheDocument();
    expect(api.find("POST", "/api/posts")[0]?.body).toEqual({
      status: "draft",
      is_featured: false,
    });

    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Fresh");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(router.history.at(-1)).toBe("/admin/posts/5"));
    expect(api.find("POST", "/api/posts")[1]?.body).toEqual({
      title: "Fresh",
      status: "draft",
      is_featured: false,
    });
  });

  it("sends only changed fields when editing", async () => {
    const { api, router, user } = setup("/admin/posts/1/edit", ({ method, url }) => {
      if (method === "PATCH") {
        return { body: { data: { ...post, title: "Changed" } } };
      }
      return url.pathname === "/api/posts/1" ? { body: { data: post } } : undefined;
    });

    const title = await screen.findByRole("textbox", { name: /Title/ });
    expect(title).toHaveValue("Hello Mosaic");
    expect(screen.getByRole("combobox", { name: /Author/ })).toHaveValue("Ada Lovelace");
    expect(api.find("GET", "/api/posts/1")[0]?.url.searchParams.get("include")).toBe("author");

    await user.clear(title);
    await user.type(title, "Changed");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(router.history.at(-1)).toBe("/admin/posts/1"));
    expect(api.find("PATCH", "/api/posts/1")[0]?.body).toEqual({ title: "Changed" });
  });

  it("runs an action with fields and maps its validation errors", async () => {
    let attempts = 0;
    const { api, user } = setup("/admin/posts/1", ({ method, url }) => {
      if (method === "POST" && url.pathname === "/api/posts/1/actions/feature-post") {
        attempts += 1;
        return attempts === 1
          ? {
              status: 422,
              body: { message: "Invalid", errors: { "fields.reason": ["Give a reason."] } },
            }
          : { body: { data: { type: "message", message: "Featured." } } };
      }
      if (url.pathname === "/api/posts/1") {
        return { body: { data: post } };
      }
      return url.pathname.startsWith("/api/") ? { body: page([]) } : undefined;
    });

    await user.click(await screen.findByRole("button", { name: "Feature" }));
    const dialog = await screen.findByRole("dialog", { name: "Feature" });
    await user.click(within(dialog).getByRole("button", { name: "Run" }));
    expect(await within(dialog).findByText("Give a reason.")).toBeInTheDocument();

    await user.type(within(dialog).getByRole("textbox", { name: /Reason/ }), "Great");
    await user.click(within(dialog).getByRole("button", { name: "Run" }));

    expect((await screen.findAllByText("Featured.")).length).toBeGreaterThan(0);
    expect(api.find("POST", "/api/posts/1/actions/feature-post")[1]?.body).toEqual({
      fields: { reason: "Great" },
    });
  });

  it("shows a not found page for unknown resources", async () => {
    setup("/admin/secrets", () => undefined);

    expect(screen.getByText("Page not found")).toBeInTheDocument();
  });

  it("navigates with panel links without reloading", async () => {
    const { router, user } = setup("/admin", ({ url }) =>
      url.pathname === "/api/users" ? { body: page([{ id: 7, name: "Ada Lovelace" }]) } : undefined,
    );

    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Users" }),
    );

    expect(router.history.at(-1)).toBe("/admin/users");
    expect(await screen.findByRole("heading", { level: 1, name: "Users" })).toBeInTheDocument();
    await act(async () => {});
  });
});
