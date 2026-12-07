import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { defaultLabels } from "../src/labels.ts";
import { AppearanceSwitcher, ThemeStyle, themeStylesheet, useAppearance } from "../src/theme.tsx";

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("themeStylesheet", () => {
  it("builds the same layered stylesheet as the Tessera theme editor", () => {
    const css = themeStylesheet({
      accent: { light: "#0B7A6A", dark: "#0F7F70" },
      gray: "#8F897F",
      radius: 8,
      fontUi: "system-ui, sans-serif",
      density: "compact",
    });

    expect(css).toMatch(/^@layer tessera\.theme \{/);
    expect(css.toLowerCase()).toContain("#0b7a6a");
    expect(css.toLowerCase()).toContain("#0f7f70");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("--ts-font-ui: system-ui, sans-serif");
    expect(css).toContain("--ts-radius-md");
  });

  it("uses one accent for both appearances", () => {
    const css = themeStylesheet({ accent: "#C0306A" }).toLowerCase();

    expect(css.match(/#c0306a/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("renders the stylesheet in a style element", () => {
    const { container } = render(<ThemeStyle theme={{ accent: "#1F5FD1" }} />);

    expect(container.querySelector("style[data-mosaic-theme]")?.textContent).toContain(
      "@layer tessera.theme",
    );
  });
});

describe("useAppearance", () => {
  it("applies the stored appearance to the document and remembers changes", () => {
    window.localStorage.setItem("mosaic-appearance", "dark");
    const { result } = renderHook(() => useAppearance());

    expect(result.current[0]).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");

    act(() => result.current[1]("system"));

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem("mosaic-appearance")).toBe("system");
  });

  it("starts from the fallback and ignores invalid stored values", () => {
    window.localStorage.setItem("mosaic-appearance", "sepia");
    const { result } = renderHook(() => useAppearance("light"));

    expect(result.current[0]).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("leaves the document alone when disabled", () => {
    document.documentElement.dataset.theme = "dark";
    window.localStorage.setItem("mosaic-appearance", "light");
    renderHook(() => useAppearance("system", false));

    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("AppearanceSwitcher", () => {
  it("offers system, light and dark", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<AppearanceSwitcher value="system" onChange={onChange} labels={defaultLabels} />);

    await user.click(screen.getByRole("combobox", { name: "Theme" }));
    await user.click(screen.getByRole("option", { name: "Dark" }));

    expect(onChange).toHaveBeenCalledWith("dark");
  });
});
