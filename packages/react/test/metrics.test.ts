import { describe, expect, it } from "vitest";
import { defaultLabels } from "../src/labels.ts";
import { formatMetric, metricTrend } from "../src/metrics.tsx";
import { createPaths } from "../src/routes.ts";
import { searchItems } from "../src/search-palette.tsx";
import { metric, schema } from "./fixtures.ts";

describe("formatMetric", () => {
  it("formats numbers, currencies and percentages with affixes", () => {
    expect(formatMetric(1234.567, metric("a", "A", "value"), "en")).toBe("1,234.57");
    expect(formatMetric(1234.5, metric("a", "A", "value", { format: "integer" }), "en")).toBe(
      "1,235",
    );
    expect(formatMetric(99.5, metric("a", "A", "value", { format: "currency:EUR" }), "en")).toBe(
      "€99.50",
    );
    expect(formatMetric(0.125, metric("a", "A", "value", { format: "percent" }), "en")).toBe(
      "12.5%",
    );
    expect(
      formatMetric(8.17, metric("a", "A", "value", { prefix: "~", suffix: " / 10" }), "en"),
    ).toBe("~8.17 / 10");
  });

  it("falls back to a plain number for an unknown currency", () => {
    expect(formatMetric(5, metric("a", "A", "value", { format: "currency:nope" }), "en")).toBe("5");
  });
});

describe("metricTrend", () => {
  it("compares with the previous period", () => {
    expect(metricTrend(150, 100, defaultLabels, "en")).toEqual({
      direction: "up",
      value: "+50%",
      note: "vs previous period",
    });
    expect(metricTrend(50, 100, defaultLabels, "en")?.direction).toBe("down");
    expect(metricTrend(100, 100, defaultLabels, "en")).toMatchObject({
      direction: "flat",
      value: "0%",
    });
  });

  it("has no trend without a previous value", () => {
    expect(metricTrend(10, null, defaultLabels)).toBeUndefined();
    expect(metricTrend(10, 0, defaultLabels)).toBeUndefined();
  });
});

describe("searchItems", () => {
  it("puts records first, grouped by resource, then matching resources", () => {
    const items = searchItems(
      schema,
      createPaths("/admin"),
      " PO ",
      [{ resource: "posts", id: 1, title: "Hello" }],
      "Resources",
    );

    expect(items).toEqual([
      {
        id: "record:posts:1",
        label: "Hello",
        description: "#1",
        group: "Posts",
        href: "/admin/posts/1",
      },
      { id: "resource:posts", label: "Posts", group: "Resources", href: "/admin/posts" },
    ]);
  });

  it("lists every resource before typing", () => {
    expect(searchItems(schema, createPaths("/admin"), "", [], "Resources")).toHaveLength(3);
  });
});
