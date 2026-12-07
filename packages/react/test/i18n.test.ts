import { authLabels, panelLabels } from "../src/i18n.ts";
import { defaultAuthLabels, defaultLabels } from "../src/labels.ts";
import { plAuthLabels, plLabels } from "../src/locales/pl.ts";

describe("panelLabels", () => {
  it("picks the label set by the language of a BCP 47 locale", () => {
    expect(panelLabels("pl-PL")).toBe(plLabels);
    expect(panelLabels("pl_PL")).toBe(plLabels);
    expect(panelLabels("PL")).toBe(plLabels);
    expect(authLabels("pl")).toBe(plAuthLabels);
  });

  it("falls back to English for missing or unknown locales", () => {
    expect(panelLabels()).toBe(defaultLabels);
    expect(panelLabels("de-DE")).toBe(defaultLabels);
    expect(authLabels("fr")).toBe(defaultAuthLabels);
  });

  it("uses Polish plural forms", () => {
    expect(plLabels.lastDays(1)).toBe("Ostatni dzień");
    expect(plLabels.lastDays(7)).toBe("Ostatnie 7 dni");
    expect(plLabels.detachTitle(1)).toBe("Odłączyć 1 rekord?");
    expect(plLabels.detachTitle(3)).toBe("Odłączyć 3 rekordy?");
    expect(plLabels.detachTitle(5)).toBe("Odłączyć 5 rekordów?");
    expect(plLabels.detachTitle(22)).toBe("Odłączyć 22 rekordy?");
    expect(plLabels.tessera.commandPalette.resultCount?.(12)).toBe("12 wyników");
    expect(plLabels.tessera.dataGrid.rowCount?.("1 284", "2 005", true)).toBe(
      "1 284 z 2 005 wierszy",
    );
  });

  it("describes data grid filter chips in Polish", () => {
    const describe = plLabels.tessera.dataGrid.filterValue;
    expect(describe?.({ type: "text", operator: "notContains", value: "x" })).toBe("nie „x”");
    expect(describe?.({ type: "range", min: 1 })).toBe("≥ 1");
    expect(
      describe?.({ type: "set", values: ["a", "b", "c"], exclude: true }, [
        { value: "a", label: "Alfa" },
      ]),
    ).toBe("nie Alfa, b +1");
  });
});
