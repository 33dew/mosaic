import {
  filterCondition,
  includableFields,
  initialListState,
  isFilterable,
  parseSort,
  serializeSort,
  toKeys,
  toListQuery,
} from "../src/list-query.ts";
import { field, posts, tags } from "./fixtures.ts";

describe("sort", () => {
  it("parses and serializes the api sort syntax", () => {
    const sort = parseSort("-published_at,title");

    expect(sort).toEqual([
      { columnId: "published_at", direction: "descending" },
      { columnId: "title", direction: "ascending" },
    ]);
    expect(serializeSort(sort)).toEqual(["-published_at", "title"]);
    expect(parseSort(null)).toEqual([]);
  });
});

describe("filterCondition", () => {
  const title = field("title", "text", { filters: ["eq", "like"] });
  const views = field("views", "integer", { filters: ["gte", "lte"] });
  const status = field("status", "enum", {
    filters: ["eq", "in", "nin"],
    options: [
      { value: "draft", label: "Draft" },
      { value: "published", label: "Published" },
      { value: "archived", label: "Archived" },
    ],
  });

  it("maps text filters to like or eq", () => {
    expect(filterCondition(title, { type: "text", operator: "contains", value: " php " })).toEqual({
      like: "php",
    });
    expect(filterCondition(title, { type: "text", operator: "equals", value: "PHP" })).toEqual({
      eq: "PHP",
    });
    expect(
      filterCondition(field("sku", "text", { filters: ["eq"] }), { type: "text", value: "A1" }),
    ).toEqual({
      eq: "A1",
    });
    expect(filterCondition(title, { type: "text", value: "  " })).toBeNull();
  });

  it("maps ranges to gte and lte", () => {
    expect(filterCondition(views, { type: "range", min: 10, max: 20 })).toEqual({
      gte: 10,
      lte: 20,
    });
    expect(filterCondition(views, { type: "range", max: 5 })).toEqual({ lte: 5 });
    expect(filterCondition(views, { type: "range" })).toBeNull();
  });

  it("maps date ranges to iso dates", () => {
    const date = field("publish_on", "date", { filters: ["gte", "lte"] });
    const datetime = field("published_at", "datetime", { filters: ["gte", "lte"] });
    const start = new Date("2026-03-01T00:00:00Z");

    expect(filterCondition(date, { type: "range", min: "2026-03-01", max: "2026-03-31￿" })).toEqual(
      {
        gte: "2026-03-01",
        lte: "2026-03-31",
      },
    );
    expect(filterCondition(datetime, { type: "range", min: start })).toEqual({
      gte: "2026-03-01T00:00:00.000Z",
    });
  });

  it("maps sets to in, nin or eq and drops filters that match everything", () => {
    expect(filterCondition(status, { type: "set", values: ["draft"] })).toEqual({ in: ["draft"] });
    expect(filterCondition(status, { type: "set", values: ["draft"], exclude: true })).toEqual({
      nin: ["draft"],
    });
    expect(
      filterCondition(status, { type: "set", values: ["draft", "published", "archived"] }),
    ).toBeNull();
    expect(
      filterCondition(field("on", "boolean", { filters: ["eq"] }), { type: "set", values: [true] }),
    ).toEqual({
      eq: true,
    });
    expect(
      filterCondition(field("on", "boolean", { filters: ["eq"] }), {
        type: "set",
        values: [true, false],
      }),
    ).toBeNull();
  });

  it("only offers filters the api supports", () => {
    expect(isFilterable(title)).toBe(true);
    expect(isFilterable(field("body", "textarea"))).toBe(false);
    expect(isFilterable(field("author", "belongsTo", { filters: ["eq"] }))).toBe(false);
  });
});

describe("toListQuery", () => {
  it("builds list parameters from the grid state", () => {
    const state = {
      ...initialListState(posts),
      sort: parseSort("-views,secret"),
      search: " hello ",
      filters: [
        { id: "status", value: { type: "set" as const, values: ["draft"] } },
        { id: "unknown", value: { type: "text" as const, value: "x" } },
      ],
      pagination: { pageIndex: 2, pageSize: 50 },
      trashed: "only" as const,
    };

    expect(toListQuery(posts, state, ["author"])).toEqual({
      abilities: true,
      page: { number: 3, size: 50 },
      sort: ["-views"],
      search: "hello",
      filter: { status: { in: ["draft"] }, trashed: "only" },
      include: ["author"],
    });
  });

  it("leaves out empty parameters", () => {
    expect(toListQuery(tags, initialListState(tags), [])).toEqual({
      abilities: true,
      page: { number: 1, size: 25 },
    });
  });

  it("includes belongs to relations of resources the user can see", () => {
    expect(includableFields(posts.fields, (key) => key === "users")).toEqual(["author"]);
    expect(includableFields(posts.fields, () => false)).toEqual([]);
  });

  it("converts grid row ids back to keys", () => {
    expect(toKeys(posts, ["1", "22"])).toEqual([1, 22]);
    expect(toKeys({ ...posts, key_type: "string" }, ["1"])).toEqual(["1"]);
  });
});
