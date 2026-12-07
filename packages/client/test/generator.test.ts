import { describe, expect, it } from "vitest";
import { generateTypes } from "../src/index.ts";
import { blogSchema } from "./fixtures/schema.ts";

describe("generateTypes", () => {
  it("generates records, inputs and the resource map", async () => {
    await expect(
      generateTypes(blogSchema, { importFrom: "../../src/index.ts" }),
    ).toMatchFileSnapshot("./generated/blog.ts");
  });

  it("quotes keys that are not identifiers and handles empty resources", () => {
    const output = generateTypes({
      resources: [
        {
          key: "order-items",
          type_name: "OrderItem",
          label: "Order items",
          singular_label: "Order item",
          title: "id",
          key_type: "string",
          default_sort: null,
          per_page: 25,
          soft_deletes: false,
          searchable: false,
          globally_searchable: false,
          fields: [],
          actions: [],
          metrics: [],
          abilities: null,
        },
      ],
    });

    expect(output).toContain('"order-items": {');
    expect(output).toContain(
      "export interface OrderItem {\n  id: string;\n  _abilities?: MosaicRecordAbilities;\n}",
    );
    expect(output).toContain("export type OrderItemCreate = Record<never, never>;");
    expect(output).toContain(
      'import type { MosaicFile, MosaicMorphReference, MosaicRecordAbilities } from "@mosaickit/client";',
    );
    expect(output).toContain('export const mosaicResourceKeys = ["order-items"] as const;');
  });
});
