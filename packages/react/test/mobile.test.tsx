import { createClient } from "@mosaickit/client";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MosaicPanel } from "../src/panel.tsx";
import { createMemoryRouter } from "../src/router.ts";
import { fakeApi, page } from "./api.ts";
import { schema } from "./fixtures.ts";

function mockViewport(narrow: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string): MediaQueryList =>
      ({
        matches: narrow && query.includes("width <"),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

function setup() {
  const api = fakeApi(({ url }) =>
    url.pathname === "/api/posts" ? { body: page([]) } : undefined,
  );
  render(
    <MosaicPanel
      client={createClient({ baseUrl: "https://shop.test/api", fetch: api.fetch })}
      router={createMemoryRouter("/admin/posts")}
      schema={schema}
      basePath="/admin"
      topbarEnd={<button type="button">Language</button>}
    />,
  );
  return userEvent.setup();
}

async function topbar(trigger: RegExp): Promise<HTMLElement> {
  const button = await screen.findByRole("button", { name: trigger });
  const bar = button.closest<HTMLElement>("header");
  if (bar === null) {
    throw new Error("The sidebar trigger is not inside the top bar.");
  }
  return bar;
}

describe("panel on narrow screens", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the settings in the top bar on wide screens", async () => {
    mockViewport(false);
    setup();

    const banner = await topbar(/^Collapse sidebar$/);
    expect(within(banner).getByRole("combobox", { name: "Theme" })).toBeInTheDocument();
    expect(within(banner).getByRole("button", { name: "Language" })).toBeInTheDocument();
  });

  it("moves the settings into the navigation drawer", async () => {
    mockViewport(true);
    const user = setup();

    const banner = await topbar(/^Open navigation$/);
    expect(within(banner).queryByRole("combobox", { name: "Theme" })).not.toBeInTheDocument();
    expect(within(banner).queryByRole("button", { name: "Language" })).not.toBeInTheDocument();

    await user.click(within(banner).getByRole("button", { name: "Open navigation" }));
    const drawer = await screen.findByRole("dialog", { name: "Main" });
    expect(within(drawer).getByRole("combobox", { name: "Theme" })).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Language" })).toBeInTheDocument();
  });
});
